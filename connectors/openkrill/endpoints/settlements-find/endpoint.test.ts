import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SHARED = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { body: { "where": "US" } };

Deno.test("openkrill#us/class-action-settlements happy: flat price, answer passed on", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#us/class-action-settlements"),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("openkrill#us/class-action-settlements provider error: zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#us/class-action-settlements"),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${SHARED}synthetic-unauthorized.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("openkrill#us/class-action-settlements schema gate", async () => {
    const unit = await testSealedUnit("openkrill#us/class-action-settlements");
    await assertRejects(
        () => estimateEndpoint(unit, { body: { "limit": 51 } }),
        Error,
        "INVALID_INPUT",
    );
    await estimateEndpoint(unit, { body: { "limit": 50 } });
});

Deno.test({
    name:
        "openkrill#us/class-action-settlements live (gated on OPENKRILL_API_KEY)",
    ignore: liveSkip("openkrill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("openkrill#us/class-action-settlements"),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.output as object).length > 0, true);
    },
});
