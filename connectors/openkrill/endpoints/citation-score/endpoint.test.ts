import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import type { Json } from "@shared/core";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SHARED = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { body: { "url": "https://example.com" } };

Deno.test("openkrill#geo/citation-score happy: flat price, answer passed on", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#geo/citation-score"),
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

Deno.test("openkrill#geo/citation-score provider error: zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#geo/citation-score"),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${SHARED}synthetic-unauthorized.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("openkrill#geo/citation-score schema gate", async () => {
    const unit = await testSealedUnit("openkrill#geo/citation-score");
    await assertRejects(
        () => estimateEndpoint(unit, { body: {} }),
        Error,
        "INVALID_INPUT",
    );
    await estimateEndpoint(unit, { body: { "sample": true } });
});

Deno.test("openkrill#geo/citation-score takes each input alone", async () => {
    const unit = await testSealedUnit("openkrill#geo/citation-score");
    const bodies: Record<string, Json>[] = [
        { url: "https://example.com" },
        { html: "<p>a</p>" },
        { text: "a" },
        { sample: true },
    ];
    for (const body of bodies) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "openkrill#geo/citation-score live (gated on OPENKRILL_API_KEY)",
    ignore: liveSkip("openkrill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("openkrill#geo/citation-score"),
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
