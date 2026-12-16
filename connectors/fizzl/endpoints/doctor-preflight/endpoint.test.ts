import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("fizzl#doctor/preflight happy (synthetic): go verdict; $0.001", async () => {
    const unit = await testSealedUnit("fizzl#doctor/preflight");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-doctor-preflight.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                url: "https://ichimoku-signal.fizzl.eu/signal/BTC-USDT",
                max_usd: "0.05",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.verdict, "go");
    assertEquals(output.safe_to_pay, true);
});

Deno.test("fizzl#doctor/preflight: url required and must be a URL", async () => {
    const unit = await testSealedUnit("fizzl#doctor/preflight");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-doctor-preflight.json`,
    );
    const rejected: Record<string, Json>[] = [{}, { url: "not a url" }];
    for (const queryParams of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});
