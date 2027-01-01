import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "attiqolabs#agri-mandi-prices";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy: charged_paise settles 25 and keeps full receipt`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: { state: "Maharashtra", commodity: "Onion", limit: 2 },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 25 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} miss: state_not_found returns HTTP 200 and settles 0`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}not-found.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { state: "NoSuchState", limit: 2 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error: 401 bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: { state: "Maharashtra", commodity: "Onion", limit: 2 },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: estimate and missing state`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, {
        body: { state: "Maharashtra", commodity: "Onion", limit: 2 },
    });
    assertEquals(est.credits, { default: 25 });
    await assertRejects(
        () => estimateEndpoint(unit, { body: { commodity: "Onion" } }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on ATTIQOLABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("attiqolabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: { state: "Maharashtra", commodity: "Onion", limit: 2 },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, unknown>;
        assertEquals(typeof out.state, "string");
        assertEquals(typeof out.charged_paise, "number");
        if (out.state === "succeeded") {
            const res = out.result as Record<string, unknown>;
            const data = res.data as Record<string, unknown>;
            assert(Array.isArray(data.records));
        }
    },
});
