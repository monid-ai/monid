import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "zaptoll#stock-quote";
const DIR = fromFileUrl(new URL("./fixtures/", import.meta.url));
const PRICE = 0.003;

Deno.test(ID + " provenance: GET /v1/stocks/quote", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.request.method, "GET");
    assertEquals(unit.doc.request.url, "https://zaptoll.com/v1/stocks/quote");
});

Deno.test(
    ID + " happy (recorded): settles at ZapToll credits_charged receipt",
    async () => {
        const unit = await testSealedUnit(ID);
        const fixture = await loadFixture(DIR + "happy.json");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { tickers: "AAPL,MSFT" } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const body = fixture.calls[0].res.body as { credits_charged: number };
        assertEquals(result.usage.credits, {
            default: body.credits_charged / 1000,
        });
        assertEquals(body.credits_charged / 1000, PRICE);
        assertEquals(result.output, fixture.calls[0].res.body);
    },
);

Deno.test(
    ID + " unknown ticker (recorded 502): provider error, not charged",
    async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { tickers: "ZZZZQQ" } },
            mode: "replay",
            fixture: await loadFixture(DIR + "not-found.json"),
        });
        assertEquals(result.httpStatus, 502);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage.credits, {});
    },
);

Deno.test(ID + " estimate: one call at the list price", async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, {
        queryParams: { tickers: "AAPL,MSFT" },
    });
    assertEquals(usage.credits, { default: PRICE });
});

Deno.test(
    ID + " schema gate: invalid inputs fail, near twins pass",
    async () => {
        const unit = await testSealedUnit(ID);
        const rejected = [
            { queryParams: {} },
            { queryParams: { tickers: "" } },
            { queryParams: { tickers: "A".repeat(61) } },
            { queryParams: { tickers: 5 } },
        ];
        for (const input of rejected) {
            await assertRejects(
                () => estimateEndpoint(unit, input as never),
                Error,
                "INVALID_INPUT",
                JSON.stringify(input),
            );
        }
        const passing = [{ queryParams: { tickers: "AAPL" } }, {
            queryParams: { tickers: "AAPL,MSFT" },
        }];
        for (const input of passing) {
            assertEquals(
                (await estimateEndpoint(unit, input as never)).credits,
                { default: PRICE },
                JSON.stringify(input),
            );
        }
    },
);
