import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#remote_wake happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#remote_wake");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { hardware_id: 101 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(output.message, "Woke screen on Pixel 7a #1.");
});

Deno.test("hardlinephone#remote_wake: device offline is a tool-level failure inside a 200, not a transport error", async () => {
    const unit = await testSealedUnit("hardlinephone#remote_wake");
    const fixture = await loadFixture(`${fixturesDir}device-offline.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { hardware_id: 101 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, false);
    assertEquals(output.message, "Device is offline.");
});

Deno.test({
    name:
        "hardlinephone#remote_wake live (gated on HARDLINEPHONE_API_KEY + HARDLINEPHONE_TEST_HARDWARE_ID)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const hardwareId = Number(
            Deno.env.get("HARDLINEPHONE_TEST_HARDWARE_ID") ?? "0",
        );
        const unit = await testSealedUnit("hardlinephone#remote_wake");
        const result = await runEndpoint({
            unit,
            input: { body: { hardware_id: hardwareId } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
