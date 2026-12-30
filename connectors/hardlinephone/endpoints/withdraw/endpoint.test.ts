import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#withdraw happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#withdraw");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { amount_usd: 20 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(
        (output.message as string).includes("Withdrawal of $20"),
        true,
    );
});

Deno.test("hardlinephone#withdraw: insufficient balance is a tool-level failure inside a 200", async () => {
    const unit = await testSealedUnit("hardlinephone#withdraw");
    const fixture = await loadFixture(
        `${fixturesDir}insufficient-balance.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { amount_usd: 1000 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, false);
});

Deno.test({
    name:
        "hardlinephone#withdraw live -- SKIPPED by default, debits a real balance",
    ignore: true,
    fn: async () => {
        const unit = await testSealedUnit("hardlinephone#withdraw");
        const result = await runEndpoint({
            unit,
            input: { body: { amount_usd: 1 } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
    },
});
