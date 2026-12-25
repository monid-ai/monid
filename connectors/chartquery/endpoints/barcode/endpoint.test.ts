import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const input = { "queryParams": { "data": "4006381333931", "type": "ean13" } };

Deno.test("chartquery#v1/barcode happy (synthetic): 3 credits; share=true sent; payload rides through", async () => {
    const unit = await testSealedUnit("chartquery#v1/barcode");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-barcode-ok.json`,
    );
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("chartquery#v1/barcode provider error (synthetic 401): data, zero usage", async () => {
    const unit = await testSealedUnit("chartquery#v1/barcode");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-barcode-unauthorized.json`,
    );
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("chartquery#v1/barcode: data required; unknown keys and share rejected", async () => {
    const unit = await testSealedUnit("chartquery#v1/barcode");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-barcode-ok.json`,
    );
    const rejected: Record<string, Json>[] = [
        {},
        { "data": "4006381333931", "type": "ean13", "bogus": 1 },
        { "data": "4006381333931", "type": "ean13", "share": false },
    ];
    for (const params of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: params },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(params),
        );
    }
});

Deno.test({
    name: "chartquery#v1/barcode live (gated on CHARTQUERY_API_KEY)",
    ignore: liveSkip("chartquery"),
    fn: async () => {
        const unit = await testSealedUnit("chartquery#v1/barcode");
        const result = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
