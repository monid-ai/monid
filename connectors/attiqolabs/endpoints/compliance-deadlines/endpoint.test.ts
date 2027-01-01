import { assertEquals, assertRejects } from "@std/assert";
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

Deno.test(`${ID} happy: charged_paise settles 25`, async () => {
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
    const out = result.output as Record<string, unknown>;
    assertEquals(out.state, "succeeded");
    assertEquals(out.charged_paise, 25);
});

Deno.test(`${ID} schema gate: estimate and invalid month`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, { body: { month: "2026-12" } });
    assertEquals(est.credits, { default: 25 });
    await assertRejects(
        () => estimateEndpoint(unit, { body: { month: "2026-13" } }),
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
        assertEquals(result.usage.credits, { default: 25 });
    },
});
