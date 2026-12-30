import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#list_remote_androids happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#list_remote_androids");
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
    assertEquals((output.message as string).includes("hardware_id 101"), true);
});

Deno.test({
    name:
        "hardlinephone#list_remote_androids live (gated on HARDLINEPHONE_API_KEY)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const unit = await testSealedUnit("hardlinephone#list_remote_androids");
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
    },
});
