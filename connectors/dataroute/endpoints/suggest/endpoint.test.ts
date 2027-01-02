import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const id = "dataroute#v1/search/suggest";

Deno.test("DataRoute suggestions: default locale, account receipt removed", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { queryParams: { q: "solar panels" } },
        mode: "replay",
        fixture: await loadFixture(fixturesDir + "synthetic-default.json"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("billing" in output, false);
    assertEquals((output.data as Record<string, unknown>).suggestions, [
        "solar panels for homes",
    ]);
});

Deno.test("DataRoute suggestions: localized empty result uses the reported charge", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { queryParams: { q: "太陽光", gl: "jp", hl: "ja" } },
        mode: "replay",
        fixture: await loadFixture(fixturesDir + "synthetic-localized.json"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.0004 });
    assertEquals(result.usage.evidence, { CALL: 1 });
});

Deno.test("DataRoute suggestions: rate limiting costs zero", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { queryParams: { q: "solar panels" } },
        mode: "replay",
        fixture: await loadFixture(fixturesDir + "synthetic-rate-limit.json"),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "DataRoute suggestions live",
    ignore: liveSkip("dataroute"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: { queryParams: { q: "solar panels" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(
            "billing" in (result.output as Record<string, unknown>),
            false,
        );
    },
});
