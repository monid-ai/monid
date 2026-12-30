import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#remote_swipe happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#remote_swipe");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                hardware_id: 101,
                x1: 540,
                y1: 2300,
                x2: 540,
                y2: 1400,
                duration_ms: 1800,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(
        output.message,
        "Swiped (540, 2300) to (540, 1400) on Pixel 7a #1.",
    );
});

Deno.test({
    name:
        "hardlinephone#remote_swipe live (gated on HARDLINEPHONE_API_KEY + HARDLINEPHONE_TEST_HARDWARE_ID)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const hardwareId = Number(
            Deno.env.get("HARDLINEPHONE_TEST_HARDWARE_ID") ?? "0",
        );
        const unit = await testSealedUnit("hardlinephone#remote_swipe");
        const result = await runEndpoint({
            unit,
            input: {
                body: { hardware_id: hardwareId, x1: 1, y1: 1, x2: 1, y2: 2 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
