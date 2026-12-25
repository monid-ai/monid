import { assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "fizzl#ichimoku/signal";
const INPUT: RunInput = {
    pathParams: { pair: "BTC-USDT" },
    queryParams: { interval: "4h" },
};

Deno.test(`${ID} happy (synthetic): output is the vendor body; $0.01`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-ichimoku-signal.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error (synthetic 401): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unauthorized-ichimoku.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: near-valid input is rejected before any call`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-ichimoku-signal.json`,
    );
    const rejected: RunInput[] = [
        { pathParams: { pair: "BTC/USDT" }, queryParams: { interval: "4h" } },
        { pathParams: { pair: "BTC-USDT" }, queryParams: { interval: "2d" } },
        { pathParams: { pair: "B" }, queryParams: { interval: "4h" } },
    ];
    for (const input of rejected) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
});

Deno.test({
    name: `${ID} live (gated on FIZZL_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("fizzl"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
        const output = result.output as Record<string, Json>;
        assertEquals(
            ["bullish", "bearish", "neutral"].includes(output.signal as string),
            true,
        );
        assertEquals(output.pair, "BTC-USDT");
    },
});
