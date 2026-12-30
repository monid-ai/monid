import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#list_plans happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#list_plans");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: {} },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(
        (output.message as string).includes("remote-android-camera"),
        true,
    );
});

Deno.test({
    name: "hardlinephone#list_plans live (gated on HARDLINEPHONE_API_KEY)",
    ignore: liveSkip("hardlinephone"),
    fn: async () => {
        const unit = await testSealedUnit("hardlinephone#list_plans");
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
    },
});
