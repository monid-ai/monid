import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("fizzl#ichimoku/signal happy (synthetic): pair in the path; $0.01", async () => {
    const unit = await testSealedUnit("fizzl#ichimoku/signal");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-ichimoku-signal.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { pair: "BTC-USDT" },
            queryParams: { interval: "4h" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals((result.output as Record<string, unknown>).signal, "bullish");
});

Deno.test("fizzl#ichimoku/signal: pair format and interval enforced", async () => {
    const unit = await testSealedUnit("fizzl#ichimoku/signal");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-ichimoku-signal.json`,
    );
    const rejected: {
        pathParams: Record<string, string>;
        queryParams: Record<string, Json>;
    }[] = [
        { pathParams: { pair: "BTC/USDT" }, queryParams: {} },
        { pathParams: { pair: "BTC-USDT" }, queryParams: { interval: "2d" } },
    ];
    for (const input of rejected) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
});
