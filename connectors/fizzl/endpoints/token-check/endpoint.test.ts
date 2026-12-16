import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const USDC_BASE = {
    chain: "base",
    address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
};

Deno.test("fizzl#presign/token happy (synthetic): SAFE; $0.01", async () => {
    const unit = await testSealedUnit("fizzl#presign/token");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-token-check.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: USDC_BASE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals((result.output as Record<string, unknown>).grade, "SAFE");
});

Deno.test("fizzl#presign/token provider error (wrong key 401): data, zero usage", async () => {
    const unit = await testSealedUnit("fizzl#presign/token");
    const fixture = await loadFixture(`${fixturesDir}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: USDC_BASE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("fizzl#presign/token: chain from the list, address required", async () => {
    const unit = await testSealedUnit("fizzl#presign/token");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-token-check.json`,
    );
    const rejected: Record<string, Json>[] = [
        { chain: "base" },
        { chain: "dogechain", address: USDC_BASE.address },
    ];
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
