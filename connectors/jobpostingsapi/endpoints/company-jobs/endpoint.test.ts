import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fx = (name: string) => loadFixture(`${fixturesDir}${name}.json`);

const ID = "jobpostingsapi#v1/companies/jobs";
const STRIPE = { pathParams: { slug: "stripe" } };

Deno.test(`${ID} happy replay (refresh omitted): 1 credit per job — 2 jobs = 2 credits`, async () => {
    const unit = await testSealedUnit(ID);
    const input: RunInput = {
        ...STRIPE,
        queryParams: { include_description: false, limit: 2 },
    };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 2 },
        evidence: { jobs: 2, refresh_minimum_topup: 0 },
    });
    const fixture = await fx("happy");
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { jobs: 2, refresh_minimum_topup: 0 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} refresh=true with 2 jobs: 5-credit minimum applies (2 jobs + 3 top-up)`, async () => {
    const unit = await testSealedUnit(ID);
    const input: RunInput = {
        ...STRIPE,
        queryParams: { include_description: false, limit: 2, refresh: true },
    };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 5 },
        evidence: { jobs: 2, refresh_minimum_topup: 3 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await fx("synthetic-refresh"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { jobs: 2, refresh_minimum_topup: 3 },
    });
});

Deno.test(`${ID} refresh=true on an empty result: zero credits (no minimum charged)`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { slug: "xyznonexistentcorp999111" },
            queryParams: { limit: 2, refresh: true },
        },
        mode: "replay",
        fixture: await fx("synthetic-refresh-empty"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { jobs: 0, refresh_minimum_topup: 0 },
    });
});

Deno.test(`${ID} empty replay (refresh omitted): zero credits`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { slug: "xyznonexistentcorp999111" },
            queryParams: { limit: 2 },
        },
        mode: "replay",
        fixture: await fx("empty"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { jobs: 0, refresh_minimum_topup: 0 },
    });
});

Deno.test(`${ID} provider error (422): zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { ...STRIPE, queryParams: { country: "Atlantis", limit: 2 } },
        mode: "replay",
        fixture: await fx("provider-error"),
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.error_code, "invalid_parameter");
});

Deno.test(`${ID}: schema gate — remote + page:1 + limit pass, missing limit / empty slug / bad pagination rejected`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await fx("happy");
    for (
        const bad of [
            { pathParams: { slug: "" }, queryParams: { limit: 2 } },
            { ...STRIPE, queryParams: {} },
            { ...STRIPE, queryParams: { limit: 0 } },
            { ...STRIPE, queryParams: { limit: 2, page: 0 } },
            { ...STRIPE, queryParams: { limit: 2, unknown_param: "x" } },
        ] as RunInput[]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: bad, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            ...STRIPE,
            queryParams: { remote: true, page: 1, limit: 10 },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on JOBPOSTINGSAPI_API_KEY): shape only`,
    ignore: liveSkip("jobpostingsapi"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { ...STRIPE, queryParams: { limit: 2 } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const output = result.output as Record<string, Json>;
        assert(Array.isArray(output.data));
        const items = output.data as Array<Record<string, Json>>;
        if (items.length > 0) {
            assert(typeof items[0].id === "string" && items[0].id.length > 0);
        }
        const delivered = items.length;
        assertEquals(result.usage, {
            credits: delivered > 0 ? { default: delivered } : {},
            evidence: { jobs: delivered, refresh_minimum_topup: 0 },
        });
    },
});
