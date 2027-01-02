import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "attiqolabs#regulatory-updates";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy: charged_paise settles 50 and keeps full receipt`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { days: 7, limit: 3 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 50 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error: 401 bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { days: 7, limit: 3 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: estimate and out-of-range days`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, { body: { days: 7, limit: 3 } });
    assertEquals(est.credits, { default: 50 });
    await assertRejects(
        () => estimateEndpoint(unit, { body: { days: 120 } }),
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
            input: { body: { days: 7, limit: 3 } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, unknown>;
        assertEquals(typeof out.state, "string");
        assertEquals(typeof out.charged_paise, "number");
        if (out.state === "succeeded") {
            const res = out.result as Record<string, unknown>;
            const data = res.data as Record<string, unknown>;
            assert(Array.isArray(data.items));
        }
    },
});
