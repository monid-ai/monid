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
const INPUT = { body: { "year": 2016, "make": "Honda", "model": "Civic" } };

Deno.test("openkrill#us/vehicle-report happy: flat price, answer passed on", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#us/vehicle-report"),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("openkrill#us/vehicle-report provider error: zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#us/vehicle-report"),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${SHARED}synthetic-unauthorized.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("openkrill#us/vehicle-report schema gate", async () => {
    const unit = await testSealedUnit("openkrill#us/vehicle-report");
    await assertRejects(
        () => estimateEndpoint(unit, { body: { "vin": "IHGCM82633A004352" } }),
        Error,
        "INVALID_INPUT",
    );
    await estimateEndpoint(unit, { body: { "vin": "1HGCM82633A004352" } });
});

Deno.test({
    name: "openkrill#us/vehicle-report live (gated on OPENKRILL_API_KEY)",
    ignore: liveSkip("openkrill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("openkrill#us/vehicle-report"),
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
