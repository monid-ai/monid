import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#request_topup happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#request_topup");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { amount_usd: 100, crypto: "bitcoin" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals((output.message as string).includes("Address:"), true);
});

Deno.test({
    name:
        "hardlinephone#request_topup live -- SKIPPED by default, pages vendor staff",
    // request_topup notifies the vendor's staff team via Telegram even though
    // it doesn't move money; don't trigger that just because a key is set.
    ignore: true,
    fn: async () => {
        const unit = await testSealedUnit("hardlinephone#request_topup");
        const result = await runEndpoint({
            unit,
            input: { body: { amount_usd: 10, crypto: "bitcoin" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
