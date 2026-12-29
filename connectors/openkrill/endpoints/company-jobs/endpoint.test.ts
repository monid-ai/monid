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
const INPUT = { body: { "companies": ["Stripe"] } };

Deno.test("openkrill#jobs/company happy: flat price, answer passed on", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#jobs/company"),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.00015 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("openkrill#jobs/company provider error: zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#jobs/company"),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${SHARED}synthetic-unauthorized.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("openkrill#jobs/company schema gate", async () => {
    const unit = await testSealedUnit("openkrill#jobs/company");
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: { "companies": ["Stripe"], "postedSince": "yesterday" },
            }),
        Error,
        "INVALID_INPUT",
    );
    await estimateEndpoint(unit, {
        body: { "companies": ["Stripe"], "postedSince": "2026-12-01" },
    });
});

Deno.test({
    name: "openkrill#jobs/company live (gated on OPENKRILL_API_KEY)",
    ignore: liveSkip("openkrill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("openkrill#jobs/company"),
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
