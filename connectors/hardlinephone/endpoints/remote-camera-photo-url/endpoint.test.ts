import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#remote_camera_photo_url happy: pulls the resource_link uri out as imageUrl", async () => {
    const unit = await testSealedUnit("hardlinephone#remote_camera_photo_url");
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
        output.imageUrl,
        "https://hardlinephone.com/mcp/screenshots/def456.jpg",
    );
});

Deno.test({
    name:
        "hardlinephone#remote_camera_photo_url live (gated on HARDLINEPHONE_API_KEY + HARDLINEPHONE_TEST_HARDWARE_ID, needs a camera-equipped device)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const hardwareId = Number(
            Deno.env.get("HARDLINEPHONE_TEST_HARDWARE_ID") ?? "0",
        );
        const unit = await testSealedUnit(
            "hardlinephone#remote_camera_photo_url",
        );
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
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.imageUrl, "string");
    },
});
