import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "attiqolabs#compliance-deadlines";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy: charged_paise settles 25 and keeps full receipt`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { month: "2026-12" } },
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

Deno.test(`${ID} provider error: 401 bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { month: "2026-12" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: estimate, invalid month, and calendar date check`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, { body: { month: "2026-12" } });
    assertEquals(est.credits, { default: 25 });
    const validDate = await estimateEndpoint(unit, {
        body: { date: "2026-02-28" },
    });
    assertEquals(validDate.credits, { default: 25 });
    await assertRejects(
        () => estimateEndpoint(unit, { body: { month: "2026-13" } }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () => estimateEndpoint(unit, { body: { date: "2026-02-31" } }),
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
            input: { body: { month: "2026-12" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, unknown>;
        assertEquals(typeof out.state, "string");
        assertEquals(typeof out.charged_paise, "number");
        if (out.state === "succeeded") {
            const res = out.result as Record<string, unknown>;
            const data = res.data as Record<string, unknown>;
            assert(Array.isArray(data.deadlines));
        }
    },
});
