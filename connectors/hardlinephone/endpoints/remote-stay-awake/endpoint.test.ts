import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#remote_stay_awake happy: reads the current setting", async () => {
    const unit = await testSealedUnit("hardlinephone#remote_stay_awake");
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
    assertEquals(
        output.message,
        "Stay awake while charging is OFF on Pixel 7a #1.",
    );
});

Deno.test("hardlinephone#remote_stay_awake: setting enabled:true turns it on", async () => {
    const unit = await testSealedUnit("hardlinephone#remote_stay_awake");
    const fixture = await loadFixture(`${fixturesDir}set-on.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { hardware_id: 101, enabled: true } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(
        output.message,
        "Stay awake while charging is ON on Pixel 7a #1.",
    );
});

Deno.test({
    name:
        "hardlinephone#remote_stay_awake live (gated on HARDLINEPHONE_API_KEY + HARDLINEPHONE_TEST_HARDWARE_ID)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const hardwareId = Number(
            Deno.env.get("HARDLINEPHONE_TEST_HARDWARE_ID") ?? "0",
        );
        const unit = await testSealedUnit("hardlinephone#remote_stay_awake");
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
