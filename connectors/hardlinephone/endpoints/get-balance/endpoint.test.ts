import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#get_balance happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#get_balance");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: {} },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(output.message, "Balance: $42.00 (4200 cents)");
});

Deno.test("hardlinephone#get_balance: 401 (missing/invalid token) is a provider error, zero usage", async () => {
    const unit = await testSealedUnit("hardlinephone#get_balance");
    const fixture = await loadFixture(`${fixturesDir}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { body: {} },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.message, "Unauthorized");
});

Deno.test({
    name: "hardlinephone#get_balance live (gated on HARDLINEPHONE_API_KEY)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const unit = await testSealedUnit("hardlinephone#get_balance");
        const result = await runEndpoint({
            unit,
            input: { body: {} },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(output.ok, true);
        assertEquals(typeof output.message, "string");
    },
});
