import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#buy_plan happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#buy_plan");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { plan: "remote-android" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(
        (output.message as string).includes("Subscription activated"),
        true,
    );
});

Deno.test("hardlinephone#buy_plan: insufficient balance is a tool-level failure inside a 200, still zero Monid usage", async () => {
    const unit = await testSealedUnit("hardlinephone#buy_plan");
    const fixture = await loadFixture(
        `${fixturesDir}insufficient-balance.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { plan: "remote-android-camera" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, false);
});

Deno.test({
    name:
        "hardlinephone#buy_plan live -- SKIPPED by default, spends real money",
    ignore: true,
    fn: async () => {
        // Deliberately not wired to liveSkip("hardlinephone"): this is the
        // one endpoint that spends the caller's real balance on a real
        // device subscription. Flip `ignore` manually with a disposable
        // test account if you need to verify it live.
        const unit = await testSealedUnit("hardlinephone#buy_plan");
        const result = await runEndpoint({
            unit,
            input: { body: { plan: "remote-android" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
    },
});
