import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * What is true across the twenty-six TickerLayer docs: the rate table, the
 * shared hooks and the error words. Each endpoint's own runs are in its
 * `endpoint.test.ts`.
 */
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** Base fee, limit over 100, limit over 500. */
const BARS = [0.03, 0.02, 0.05];

/**
 * US dollars per call. LITERALS on purpose: no response carries a meter, so
 * this table is what stands between a typo and a wrong bill. SOURCE:
 * https://x402.tickerlayer.com/catalog and the amount in each live 402
 * challenge, read 2026-12-30. A new endpoint must add its row.
 */
const RATE: Record<string, number | number[]> = {
    "v1/bond/last/{symbol}": 0.01,
    "v1/commodities/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}": BARS,
    "v1/commodities/quote/{symbol}": 0.01,
    "v1/commodities/snapshot/{symbol}": 0.02,
    "v1/commodities/symbols": 0.02,
    "v1/crypto/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}": BARS,
    "v1/crypto/quote/{symbol}": 0.01,
    "v1/crypto/snapshot/{symbol}": 0.02,
    "v1/crypto/symbols": 0.02,
    "v1/etfs/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}": BARS,
    "v1/etfs/quote/{symbol}": 0.01,
    "v1/etfs/snapshot/{symbol}": 0.02,
    "v1/forex/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}": BARS,
    "v1/forex/quote/{symbol}": 0.01,
    "v1/forex/snapshot/{symbol}": 0.02,
    "v1/forex/symbols": 0.02,
    "v1/indices/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}": BARS,
    "v1/indices/quote/{symbol}": 0.01,
    "v1/indices/snapshot/{symbol}": 0.02,
    "v1/indices/symbols": 0.02,
    "v1/markets/holidays": 0.02,
    "v1/markets/sessions": 0.01,
    "v1/markets/status": 0.01,
    "v1/stocks/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}": BARS,
    "v1/stocks/quote/{symbol}": 0.01,
    "v1/stocks/snapshot/{symbol}": 0.02,
};

const tickerlayerDocs = async () =>
    Object.entries((await testBundle()).endpoints)
        .filter(([id]) => id.startsWith("tickerlayer#"));

Deno.test("tickerlayer: the compiled docs carry exactly the rate table", async () => {
    const compiled = (await tickerlayerDocs()).map(([id, { usage }]) => {
        const { model } = usage;
        const amount = "components" in model
            ? Object.values(model.components).map((line) =>
                line.consumes.amount
            )
            : "consumes" in model
            ? model.consumes.amount
            : 0;
        return [id.replace("tickerlayer#", ""), amount];
    });
    assertEquals(Object.fromEntries(compiled), RATE);
});

Deno.test("tickerlayer: fn provenance: one inject that adds nothing, one fromError, one pair of bars fns", async () => {
    const { fnTable } = await testBundle();
    const docs = await tickerlayerDocs();
    const keys = (
        pick: (doc: typeof docs[number][1]) => string | undefined,
    ) => [...new Set(docs.map(([, doc]) => pick(doc)))];

    const injects = keys((doc) => doc.auth.inject.$fn.key);
    assertEquals(injects.length, 1);
    const inject = fnTable[injects[0]!];
    assertEquals("src" in inject && inject.src, "({data})=>data.request");

    const fromErrors = keys((doc) => doc.output.fromError?.$fn.key);
    assertEquals(fromErrors.length, 1);
    assertEquals(
        fnTable[fromErrors[0]!].provenance,
        "connectors/tickerlayer/provider.ts#output.fromError",
    );

    const bars = docs.filter(([id]) => id.includes("/agg/"));
    assertEquals(bars.length, 6);
    assertEquals(
        new Set(bars.map(([, doc]) => doc.usage.evidence.$fn.key)).size,
        1,
    );
    for (const [id, doc] of docs) {
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
});

Deno.test("tickerlayer: the vendor's error words reach the caller, an unreadable body does not break the run", async () => {
    const unit = await testSealedUnit("tickerlayer#v1/forex/quote/{symbol}");
    const cases: [number, Json, string, string][] = [
        [
            404,
            { error: "resource_not_settled", message: "symbol not available" },
            "resource_not_settled",
            "symbol not available",
        ],
        [
            429,
            { error: "x402_endpoint_rate_limited" },
            "x402_endpoint_rate_limited",
            "TickerLayer could not answer this call.",
        ],
        [
            502,
            "<html>Bad gateway</html>",
            "provider_error",
            "TickerLayer could not answer this call.",
        ],
    ];
    for (const [status, body, code, message] of cases) {
        const fixture = await loadFixture(`${FIXTURES}payment-required.json`);
        fixture.calls[0].req.url =
            "https://x402.tickerlayer.com/v1/forex/quote/EURUSD";
        fixture.calls[0].res = { status, body };
        const result = await runEndpoint({
            unit,
            input: { pathParams: { symbol: "EURUSD" } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, { code, message, raw: body });
    }
});
