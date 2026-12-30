import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("hardlinephone#cancel_subscription happy: unwraps the MCP text block", async () => {
    const unit = await testSealedUnit("hardlinephone#cancel_subscription");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { subscription_id: 55 } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ok, true);
    assertEquals(output.message, "Subscription 55 has been cancelled.");
});

Deno.test("hardlinephone#cancel_subscription: unknown id is a tool-level failure inside a 200", async () => {
    const unit = await testSealedUnit("hardlinephone#cancel_subscription");
    const fixture = await loadFixture(`${fixturesDir}not-found.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { subscription_id: 999999 } },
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
        "hardlinephone#cancel_subscription live -- SKIPPED by default, cancels a real subscription",
    // Cancelling a real subscription is destructive; do not run just because
    // a credential happens to be set. Flip `ignore` manually with a
    // disposable test account if needed.
    ignore: true,
    fn: async () => {
        const subscriptionId = Number(
            Deno.env.get("HARDLINEPHONE_TEST_SUBSCRIPTION_ID") ?? "0",
        );
        const unit = await testSealedUnit("hardlinephone#cancel_subscription");
        const result = await runEndpoint({
            unit,
            input: { body: { subscription_id: subscriptionId } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
