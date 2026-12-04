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
const ID = "trendiq#v1/analyze";
const BODY = { symbol: "BTC", timeRange: "1h" };

Deno.test("trendiq#v1/analyze happy (synthetic): a plan bills $0.50, bookkeeping left out", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-analyze-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: BODY },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.5 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.signal, "buy_pullback");
    assertEquals(
        [output.entry, output.stopLoss, output.takeProfit],
        [91850, 90720, 94980],
    );
    assertEquals((output.reasons as unknown[]).length, 3);
    for (
        const dropped of [
            "analysisMeta",
            "chartFigure",
            "tradeHistoryId",
            "holding",
        ]
    ) {
        assertEquals(dropped in output, false, dropped);
    }
});

for (
    const [name, status] of [
        ["synthetic-analyze-no-plan", 422],
        ["synthetic-analyze-unknown-market", 404],
        ["synthetic-unauthorized", 401],
    ] as const
) {
    Deno.test(`trendiq#v1/analyze provider error (${status}): data, zero usage`, async () => {
        const unit = await testSealedUnit(ID);
        const fixture = await loadFixture(`${fixturesDir}${name}.json`);
        const result = await runEndpoint({
            unit,
            input: { body: BODY },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            typeof (result.output as Record<string, unknown>).detail,
            "string",
        );
    });
}

Deno.test("trendiq#v1/analyze: market and timeframe are checked before the call", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-analyze-ok.json`,
    );
    const rejected: Record<string, Json>[] = [
        { timeRange: "1h" },
        { symbol: "BTC" },
        { symbol: "BTC", timeRange: "5m" },
        { symbol: "BTC/USDT", timeRange: "1h" },
        { symbol: "", timeRange: "1h" },
        { symbol: "@107", timeRange: "1h" },
        { symbol: "BTC", timeRange: "1h", venue: "binance" },
        { symbol: "BTC", timeRange: "1h", userLanguage: "fr" },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
});

Deno.test({
    name: "trendiq#v1/analyze live (gated on TRENDIQ_API_KEY)",
    ignore: liveSkip("trendiq"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { symbol: "ETH", timeRange: "4h" } },
            mode: "live",
        });
        // A chart with no setup is a free 422; anything else must be a plan.
        if (result.httpStatus === 422) {
            assertEquals(result.usage, { credits: {}, evidence: {} });
            return;
        }
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.credits, { default: 0.5 });
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.entry, "number");
        assertEquals(typeof output.signal, "string");
    },
});
