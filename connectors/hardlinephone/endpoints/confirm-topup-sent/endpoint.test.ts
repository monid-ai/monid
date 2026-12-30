import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#confirm_topup_sent happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#confirm_topup_sent");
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
    assertEquals((output.message as string).includes("Thanks!"), true);
});

Deno.test({
    name:
        "hardlinephone#confirm_topup_sent live -- SKIPPED by default, notifies vendor staff of a real claimed payment",
    ignore: true,
    fn: async () => {
        const unit = await testSealedUnit("hardlinephone#confirm_topup_sent");
        const result = await runEndpoint({
            unit,
            input: { body: { amount_usd: 10, crypto: "bitcoin" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
    },
});
