import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrapely#enrich/website";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: one domain found of two handles, a miss is free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { handles: ["theodormarcu", "zzqxnohandle99"] } },
        mode: "replay",
        fixture: await loadFixture(`${chains}enrich-website-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as {
        results: { domain: string | null; charged_usd: number }[];
    };
    assertEquals(output.results.length, 2);
    assertEquals("charged_usd" in output, false);
    assertEquals("balance_usd" in output, false);
    // pluck is exact: the per-handle receipts survive as provenance
    assertEquals(output.results[0].domain, "cognition.com");
    assertEquals(output.results[0].charged_usd, 0.01);
    assertEquals(output.results[1].domain, null);
});

Deno.test(`${ID} estimate: one domain per distinct handle`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, { body: { handles: ["a", "b", "a"] } }),
        { credits: { default: 0.02 }, evidence: { RESULT: 2 } },
    );
});

Deno.test(`${ID}: 1-10 handles`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}enrich-website-ok.json`);
    for (
        const handles of [[], Array.from({ length: 11 }, (_, i) => `h${i}`)]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body: { handles } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the edges clear the gate (estimate validates, no IO)
    for (const n of [1, 10]) {
        const handles = Array.from({ length: n }, (_, i) => `h${i}`);
        assertEquals(
            (await estimateEndpoint(unit, { body: { handles } })).evidence,
            { RESULT: n },
        );
    }
});

Deno.test(`${ID} provider error (recorded 401): isProviderError, free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { handles: ["theodormarcu"] } },
        mode: "replay",
        fixture: await loadFixture(`${chains}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: `${ID} live (gated on SCRAPELY_API_KEY)`,
    ignore: liveSkip("scrapely"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { handles: ["paulg"] } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(
            Array.isArray((result.output as { results?: unknown }).results),
            true,
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
