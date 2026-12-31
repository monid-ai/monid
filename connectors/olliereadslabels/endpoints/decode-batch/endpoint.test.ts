import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("olliereadslabels#v1/decode-batch: compiled contract and flat $0.002 rate", async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints["olliereadslabels#v1/decode-batch"];
    assertEquals(
        doc.request.url,
        "https://olliereadslabels.com/api/v1/decode-batch",
    );
    assertEquals(doc.request.method, "POST");
    assertEquals(doc.usage.model.kind, "PER_CALL");
    if (doc.usage.model.kind === "PER_CALL") {
        assertEquals(doc.usage.model.consumes, {
            credit: "default",
            amount: 0.002,
        });
    }
    assertEquals(doc.usage.consolidate, undefined);
    const injectFn = bundle.fnTable[doc.auth.inject.$fn.key];
    assertEquals("src" in injectFn && injectFn.src, "({data})=>data.request");
});

Deno.test("olliereadslabels#v1/decode-batch happy (synthetic): settles $0.002 per call", async () => {
    const unit = await testSealedUnit("olliereadslabels#v1/decode-batch");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                items: [
                    {
                        id: "sku-serum-01",
                        name: "Night Renewal Serum",
                        category: "cosmetics",
                        ingredients_text:
                            "Water, Glycerin, Niacinamide, Parfum, Linalool, Retinol",
                    },
                    {
                        id: "sku-pb-02",
                        name: "Sugar-Free Peanut Butter",
                        category: "food",
                        ingredients_text:
                            "Roasted Peanuts, Birch Sugar, Palm Oil, Salt",
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("olliereadslabels#v1/decode-batch 402 (recorded): unpaid challenge settles at zero", async () => {
    const unit = await testSealedUnit("olliereadslabels#v1/decode-batch");
    const fixture = await loadFixture(`${fixturesDir}payment-required.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                items: [
                    {
                        id: "sku-serum-01",
                        ingredients_text: "Water, Glycerin, Linalool",
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.code, "payment_required");
});

Deno.test("olliereadslabels#v1/decode-batch 400 (synthetic): validation error settles at zero", async () => {
    const unit = await testSealedUnit("olliereadslabels#v1/decode-batch");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-invalid-batch.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                items: [
                    {
                        ingredients_text: " ",
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.code, "invalid_item");
});
