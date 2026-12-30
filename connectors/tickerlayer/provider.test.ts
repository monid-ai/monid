import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The TickerLayer suite, table driven (the channel3 layout): twenty-six
 * synchronous GETs that share one auth, one error shape and two price rules
 * are tested here rather than in twenty-six near-identical files.
 *
 * No response carries a meter, so the table below is what stands between a
 * typo and a wrong bill. The prices are LITERALS on purpose: they come from
 * https://x402.tickerlayer.com/catalog and from the amount in each 402
 * challenge (read 2026-12-30), never from the defs. A new endpoint must add
 * its row.
 */
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

type Row = { fixture: string; price: number; input: RunInput };
const BARS = "agg/{symbol}/{multiplier}/{timespan}/{from}/{to}";
const SYMBOL: Record<string, string> = {
    forex: "EURUSD",
    commodities: "XAUUSD",
    indices: "US500",
    crypto: "BTCUSD",
    stocks: "US:KO",
    etfs: "US500ETF",
};
/** Stocks and ETFs have no symbols endpoint here: see the proposal. */
const LISTED = ["forex", "commodities", "indices", "crypto"];

const barsInput = (symbol: string, query: Record<string, Json>): RunInput => ({
    pathParams: {
        symbol,
        multiplier: "1",
        timespan: "day",
        from: "2026-12-21",
        to: "2026-12-29",
    },
    queryParams: query,
});

const ENDPOINTS: Record<string, Row> = {
    "tickerlayer#v1/bond/last/{symbol}": {
        fixture: "bond-last",
        price: 0.01,
        input: { pathParams: { symbol: "US:10Y" } },
    },
    "tickerlayer#v1/markets/status": {
        fixture: "markets-status",
        price: 0.01,
        input: { queryParams: { asset: "forex", symbol: "EURUSD" } },
    },
    "tickerlayer#v1/markets/sessions": {
        fixture: "markets-sessions",
        price: 0.01,
        input: {
            queryParams: {
                asset: "stocks",
                symbol: "US:KO",
                date: "2026-12-30",
            },
        },
    },
    "tickerlayer#v1/markets/holidays": {
        fixture: "markets-holidays",
        price: 0.02,
        input: { queryParams: { asset: "stocks", market: "US", year: 2027 } },
    },
};
for (const [asset, symbol] of Object.entries(SYMBOL)) {
    const root = `tickerlayer#v1/${asset}`;
    if (LISTED.includes(asset)) {
        ENDPOINTS[`${root}/symbols`] = {
            fixture: `${asset}-symbols`,
            price: 0.02,
            input: {},
        };
    }
    ENDPOINTS[`${root}/quote/{symbol}`] = {
        fixture: `${asset}-quote`,
        price: 0.01,
        input: { pathParams: { symbol } },
    };
    ENDPOINTS[`${root}/snapshot/{symbol}`] = {
        fixture: `${asset}-snapshot`,
        price: 0.02,
        input: { pathParams: { symbol } },
    };
    ENDPOINTS[`${root}/${BARS}`] = {
        fixture: `${asset}-bars`,
        price: 0.03,
        input: barsInput(symbol, { limit: 2, sort: "desc" }),
    };
}

const happy = (row: Row) =>
    loadFixture(`${FIXTURES}synthetic-${row.fixture}.json`);

/** Replay one error chain against any request of the endpoint. */
const failing = async (row: Row, status: number, body: Json) => {
    const fixture = await happy(row);
    fixture.calls[0].res = { status, body };
    return fixture;
};

/** Money is compared to the micro-dollar, the unit the 402 is priced in. */
const micros = (credits: Record<string, number>) =>
    Math.round((credits.default ?? 0) * 1e6);

Deno.test("tickerlayer: the table covers exactly the 26 compiled endpoints", async () => {
    const compiled = Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("tickerlayer#"))
        .sort();
    assertEquals(compiled.length, 26);
    assertEquals(compiled, Object.keys(ENDPOINTS).sort());
});

Deno.test("tickerlayer: every happy run bills its price and returns the body untouched", async () => {
    for (const [id, row] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const fixture = await happy(row);
        const result = await runEndpoint({
            unit,
            input: row.input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(micros(result.usage.credits), row.price * 1e6, id);
        assertEquals(result.output, fixture.calls[0].res.body, id);
    }
});

Deno.test("tickerlayer: bars are priced by the limit, and the estimate equals the bill", async () => {
    const steps: [number | undefined, number][] = [
        [1, 30_000],
        [100, 30_000],
        [101, 50_000],
        [500, 50_000],
        [undefined, 50_000], // the gateway's default page is 500 bars
        [501, 100_000],
        [1000, 100_000],
    ];
    for (const [asset, symbol] of Object.entries(SYMBOL)) {
        const id = `tickerlayer#v1/${asset}/${BARS}`;
        const unit = await testSealedUnit(id);
        for (const [limit, price] of steps) {
            const input = barsInput(
                symbol,
                limit === undefined ? {} : { limit },
            );
            const fixture = await happy(ENDPOINTS[id]);
            const url = new URL(fixture.calls[0].req.url);
            url.search = `?limit=${limit ?? 500}`;
            fixture.calls[0].req.url = url.href;
            const result = await runEndpoint({
                unit,
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(micros(result.usage.credits), price, `${id} ${limit}`);
            const estimate = await estimateEndpoint(unit, input);
            assertEquals(micros(estimate.credits), price, `${id} ${limit}`);
        }
    }
});

Deno.test("tickerlayer: an unpaid call is a named 402 at zero usage on every endpoint", async () => {
    const recorded = await loadFixture(`${FIXTURES}payment-required.json`);
    const { status, body } = recorded.calls[0].res;
    assertEquals(status, 402);
    for (const [id, row] of Object.entries(ENDPOINTS)) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: row.input,
            mode: "replay",
            fixture: await failing(row, status, body),
        });
        assertEquals(result.httpStatus, 402, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        const output = result.output as Record<string, Json>;
        assertEquals(output.code, "payment_required", id);
        assertEquals(output.raw, body, id);
    }
});

Deno.test("tickerlayer: the vendor's error words reach the caller, an unreadable body does not break the run", async () => {
    const id = "tickerlayer#v1/forex/quote/{symbol}";
    const unit = await testSealedUnit(id);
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
        const result = await runEndpoint({
            unit,
            input: ENDPOINTS[id].input,
            mode: "replay",
            fixture: await failing(ENDPOINTS[id], status, body),
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, { code, message, raw: body });
    }
});

Deno.test("tickerlayer: no endpoint asks for a credential or sends one", async () => {
    const { endpoints } = await testBundle();
    for (const id of Object.keys(ENDPOINTS)) {
        const text = JSON.stringify(endpoints[id]);
        assert(!/api[-_]?key/i.test(text), id);
    }
});

Deno.test("tickerlayer: inputs the gateway would refuse never reach the wire, their near twins do", async () => {
    const quote = (asset: string) => `tickerlayer#v1/${asset}/quote/{symbol}`;
    const bars = `tickerlayer#v1/forex/${BARS}`;
    const at = "tickerlayer#v1/markets/status";
    const dated = (from: string): RunInput => ({
        pathParams: {
            ...barsInput("EURUSD", {}).pathParams as Record<string, string>,
            from,
        },
    });
    const cases: [string, RunInput, RunInput][] = [
        [
            quote("stocks"),
            { pathParams: { symbol: "KO" } },
            { pathParams: { symbol: "DE:BMW" } },
        ],
        [
            quote("forex"),
            { pathParams: { symbol: "EUR/USD" } },
            { pathParams: { symbol: "USDTRY" } },
        ],
        [
            quote("forex"),
            { pathParams: { symbol: "EURUSD" }, queryParams: { x: "1" } },
            { pathParams: { symbol: "EURUSD" } },
        ],
        [
            "tickerlayer#v1/bond/last/{symbol}",
            { pathParams: { symbol: "US10Y" } },
            { pathParams: { symbol: "UK:2Y" } },
        ],
        [
            bars,
            barsInput("EURUSD", { limit: 1001 }),
            barsInput("EURUSD", { limit: 1000 }),
        ],
        [bars, dated("21-12-2026"), dated("2026-12-01")],
        [
            at,
            { queryParams: { at: "2027-01-04" } },
            { queryParams: { at: "2027-01-04T15:00:00Z" } },
        ],
        [
            "tickerlayer#v1/markets/holidays",
            { queryParams: { market: "US", year: "2027" } },
            { queryParams: { market: "US", year: 2027 } },
        ],
    ];
    for (const [id, refused, accepted] of cases) {
        const unit = await testSealedUnit(id);
        const fixture = await happy(ENDPOINTS[id]);
        await assertRejects(
            () =>
                runEndpoint({ unit, input: refused, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
        await assertInputAccepted({
            unit,
            input: accepted,
            mode: "replay",
            fixture,
        });
    }
});
