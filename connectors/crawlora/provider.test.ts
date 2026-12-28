import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** Credits per successful call, written as literals: measured 2026-12-28 on a
 *  metered account (balance before and after each call). */
const PRICE: Record<string, number> = {
    "crawlora#sofascore/live-events": 1,
    "crawlora#sofascore/search": 1,
    "crawlora#tradingview/search": 2,
    "crawlora#tradingview/symbol": 2,
    "crawlora#tradingview/symbol/technicals": 2,
    "crawlora#rottentomatoes/search": 2,
    "crawlora#justwatch/search": 3,
    "crawlora#vividseats/search": 3,
    "crawlora#flightradar24/search": 1,
    "crawlora#tcgplayer/search": 1,
    "crawlora#stockx/search": 2,
    "crawlora#company/enrich": 10,
};

Deno.test("crawlora: the catalog holds exactly the priced endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("crawlora#")
    );
    assertEquals(ids.sort(), Object.keys(PRICE).sort());
    for (const id of ids) {
        const model = bundle.endpoints[id].usage.model as {
            consumes: { amount: number };
        };
        assertEquals(model.consumes.amount, PRICE[id], id);
    }
});

const errors: [string, string, number, Record<string, string>, unknown][] = [
    [
        "not-found",
        "crawlora#tradingview/symbol",
        404,
        { symbol: "NASDAQ:ZZQXN" },
        {
            code: "not_found",
            message: "tradingview has no symbol NASDAQ:ZZQXN",
        },
    ],
    [
        "invalid-key",
        "crawlora#sofascore/search",
        401,
        { q: "arsenal" },
        {
            code: "provider_unavailable",
            message: "Service temporarily unavailable. Retry later.",
        },
    ],
    [
        "bad-request",
        "crawlora#company/enrich",
        400,
        {},
        {
            code: "bad_request",
            message: "domain or linkedin_url is required",
        },
    ],
];

for (const [chain, id, status, queryParams, expected] of errors) {
    Deno.test(`crawlora ${chain} (recorded): ${status} is free and digestible`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: { queryParams },
            mode: "replay",
            fixture: await loadFixture(`${chains}${chain}.json`),
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, expected);
    });
}

Deno.test("crawlora empty search (recorded): a 200 with no results is billed", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("crawlora#sofascore/search"),
        input: { queryParams: { q: "zzqxnonexistent9471" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}empty-search.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
});
