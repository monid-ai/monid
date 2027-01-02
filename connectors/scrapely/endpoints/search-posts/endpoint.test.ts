import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrapely#search/posts";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: charged_usd claim agrees with the per-post fold and is plucked`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                query: 'from:stevejobs "essay" since:2026-11-01',
                type: "top",
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}search-posts-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.00015 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("charged_usd" in output, false);
    assertEquals((output.posts as unknown[]).length, 1);
    assertEquals(typeof output.next_cursor, "string");
});

Deno.test(`${ID} empty search: free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { query: "from:stevejobs qzxwvkjplmh", type: "latest" },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}search-posts-empty.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} estimate: no limiting knob, so one full page of 20`, async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, { body: { query: "x" } });
    assertEquals(usage.evidence, { RESULT: 20 });
    assertEquals(Math.abs((usage.credits.default ?? 0) - 0.003) < 1e-12, true);
});

Deno.test(`${ID}: query required, type is top|latest`, async () => {
    const unit = await testSealedUnit(ID);
    const body = unit.doc.input.schema.body as {
        required?: string[];
        properties: Record<string, { enum?: string[] }>;
    };
    assertEquals(body.required, ["query"]);
    assertEquals(body.properties.type.enum, ["top", "latest"]);
    // the compiled gate: near-valid bad inputs are refused before the wire
    for (
        const bad of [
            { query: "x", type: "invalid" },
            { query: "x".repeat(501) },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body: bad }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    // ...and their near-twins pass (estimate validates, no IO)
    for (
        const good of [
            { query: "x", type: "latest" },
            { query: "x".repeat(500) },
        ] as Record<string, Json>[]
    ) {
        assertEquals(
            (await estimateEndpoint(unit, { body: good })).evidence,
            { RESULT: 20 },
        );
    }
});

Deno.test({
    name: `${ID} live (gated on SCRAPELY_API_KEY)`,
    ignore: liveSkip("scrapely"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { query: "from:XDevelopers", type: "latest" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
