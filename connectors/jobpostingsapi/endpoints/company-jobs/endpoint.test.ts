import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fx = (name: string) => loadFixture(`${fixturesDir}${name}.json`);

const estimateWithoutIo = async (id: string, input: RunInput) => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not IO")),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    return await loaded.estimate(input);
};

const ID = "jobpostingsapi#v1/companies/jobs";
const STRIPE = { pathParams: { slug: "stripe" } };

Deno.test(`${ID} happy replay (refresh omitted): 1 credit per job — 2 jobs = 2 credits`, async () => {
    const input: RunInput = {
        ...STRIPE,
        queryParams: { include_description: false, limit: 2 },
    };
    assertEquals((await estimateWithoutIo(ID, input)).credits, {
        default: 2,
    });
    const fixture = await fx("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 2 });
    assertEquals(result.usage.evidence.jobs, 2);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} refresh=true with 2 jobs: 5-credit minimum applies (2 jobs + 3 top-up)`, async () => {
    const input: RunInput = {
        ...STRIPE,
        queryParams: { include_description: false, limit: 2, refresh: true },
    };
    // estimate { refresh: true, limit: 2 } -> 2 + max(0, 5 - 2) = 5 credits
    assertEquals((await estimateWithoutIo(ID, input)).credits, {
        default: 5,
    });
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await fx("synthetic-refresh"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 5 });
    assertEquals(result.usage.evidence.jobs, 2);
    assertEquals(result.usage.evidence.refresh_minimum_topup, 3);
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
    assertEquals(result.usage.credits, {});
    assertEquals(result.usage.evidence.jobs ?? 0, 0);
    assertEquals(result.usage.evidence.refresh_minimum_topup ?? 0, 0);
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
    assertEquals(result.usage.credits, {});
});

Deno.test(`${ID} provider error (422): zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { ...STRIPE, queryParams: { country: "Atlantis" } },
        mode: "replay",
        fixture: await fx("provider-error"),
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.error_code, "invalid_parameter");
});

Deno.test(`${ID}: schema gate — remote + page:1 pass, empty slug / bad pagination rejected`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await fx("happy");
    for (
        const bad of [
            { pathParams: { slug: "" } },
            { ...STRIPE, queryParams: { limit: 0 } },
            { ...STRIPE, queryParams: { page: 0 } },
            { ...STRIPE, queryParams: { unknown_param: "x" } },
        ] as RunInput[]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: bad, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    // near twin: passes the gate, fails later at replay URL matching
    const err = await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { ...STRIPE, queryParams: { remote: true, page: 1 } },
                mode: "replay",
                fixture,
            }),
        Error,
    );
    assertEquals(err.message.includes("INVALID_INPUT"), false, err.message);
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
        assertEquals(
            (result.usage.credits as Record<string, number>).default ?? 0,
            (output.data as Json[]).length,
        );
    },
});
