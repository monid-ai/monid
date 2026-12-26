import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "ohfax#quote";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const body = {
    to: "512-555-0123",
    document_url: "https://example.com/document.pdf",
};

Deno.test("ohfax provenance: two endpoints share one error projection", async () => {
    const { endpoints } = await testBundle();
    const ids = Object.keys(endpoints).filter((id) => id.startsWith("ohfax#"));
    assertEquals(ids.sort(), ["ohfax#quote", "ohfax#send"]);
    assertEquals(
        endpoints["ohfax#quote"].output?.fromError,
        endpoints["ohfax#send"].output?.fromError,
    );
});

Deno.test(`${ID} happy: free, and nothing about Oh Fax's own checkout`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}quote-ok.json`),
    });
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        to: "+15125550123",
        pages: 1,
        amount: "$2.00",
        currency: "usd",
        line_type: "voip",
        warnings: [],
    });
});

Deno.test(`${ID} provider error: the reason passes through`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { ...body, to: "+44 20 7946 0958" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}quote-rejected.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "number_unsupported_country",
        message: "Only US and Canadian fax numbers (+1) are supported.",
    });
});

Deno.test(`${ID} schema gate: exactly one document`, async () => {
    const unit = await testSealedUnit(ID);
    const rejected: Json[] = [
        { to: body.to },
        { document_url: body.document_url },
        { ...body, document_base64: "JVBERi0=" },
        { ...body, document_url: "ftp://example.com/document.pdf" },
    ];
    for (const bad of rejected) {
        await assertRejects(
            () => estimateEndpoint(unit, { body: bad }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(bad),
        );
    }
    await estimateEndpoint(unit, { body });
    await estimateEndpoint(unit, {
        body: { to: body.to, document_base64: "JVBERi0=" },
    });
});

const liveTo = Deno.env.get("OHFAX_LIVE_TO");
Deno.test({
    name: `${ID} live (gated on OHFAX_API_KEY and OHFAX_LIVE_TO)`,
    ignore: liveSkip("ohfax") || !liveTo,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    to: liveTo!,
                    document_url: "https://www.irs.gov/pub/irs-pdf/fw9.pdf",
                },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals(
            typeof (result.output as { pages: number }).pages,
            "number",
        );
    },
});
