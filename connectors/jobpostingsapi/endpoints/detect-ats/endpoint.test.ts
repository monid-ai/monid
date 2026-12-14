import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fx = (name: string) => loadFixture(`${fixturesDir}${name}.json`);

const ID = "jobpostingsapi#v1/tools/ats-detector";

Deno.test(`${ID} happy replay: FREE — zero credits`, async () => {
    const fixture = await fx("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { company: "stripe.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} empty replay (no ATS detected): still zero credits`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { company: "xyznonexistentcorp999111.invalid" } },
        mode: "replay",
        fixture: await fx("empty"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} provider error (400): zero usage & structured digest`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { company: " " } },
        mode: "replay",
        fixture: await fx("provider-error"),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assert(typeof out.message === "string" && out.message.length > 0);
});

Deno.test(`${ID}: schema gate — company is required, unknown fields rejected`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await fx("happy");
    for (
        const bad of [
            {},
            { company: "" },
            { company: "stripe.com", unknown_param: "x" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: bad as Record<string, Json> },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name:
        `${ID} live (gated on JOBPOSTINGSAPI_API_KEY): shape only, always free`,
    ignore: liveSkip("jobpostingsapi"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { company: "stripe.com" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const output = result.output as Record<string, Json>;
        const data = output.data as Record<string, Json>;
        assert(typeof data === "object" && data !== null);
        assertEquals(typeof data.detected, "boolean");
    },
});
