import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "attiqolabs#markets-rates";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy: charged_paise settles 10 with empty input`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { RESULT: 1 },
    });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.state, "succeeded");
    assertEquals(out.charged_paise, 10);
});

Deno.test(`${ID} estimate accepts {}`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, { body: {} });
    assertEquals(est.credits, { default: 10 });
});

Deno.test({
    name: `${ID} live (gated on ATTIQOLABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("attiqolabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {},
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage.credits, { default: 10 });
    },
});
