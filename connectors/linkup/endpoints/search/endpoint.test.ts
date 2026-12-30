import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "linkup#search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): fast searchResults bills the $0.005 line`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                q: "latest advances in solid-state batteries",
                depth: "fast",
                maxResults: 3,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // no vendor meter: the derived fold IS the bill (outputType defaulted
    // to searchResults at the binding)
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { search: 1 },
    });
    const results = (result.output as { results: { type: string }[] })
        .results;
    assertEquals(results.length, 2); // record trims
    assertEquals(results[0].type, "text");
});

Deno.test(`${ID} sourced answer (recorded): bills the $0.006 line`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}sourced-answer.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                q: "When was Deno 2.0 released?",
                depth: "standard",
                outputType: "sourcedAnswer",
                maxResults: 3,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.006 },
        evidence: { answer: 1 },
    });
    const output = result.output as { answer: string; sources: unknown[] };
    assertEquals(typeof output.answer, "string");
    assertEquals(output.sources.length, 2);
});

Deno.test(`${ID} deep: the 10x lines settle from the request`, async () => {
    const unit = await testSealedUnit(ID);
    // replay matches method + url, so one chain serves every price cell
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const deep = await runEndpoint({
        unit,
        input: { body: { q: "solid-state batteries", depth: "deep" } },
        mode: "replay",
        fixture,
    });
    assertEquals(deep.usage, {
        credits: { default: 0.05 },
        evidence: { deep_search: 1 },
    });
    const deepAnswer = await runEndpoint({
        unit,
        input: {
            body: {
                q: "solid-state batteries",
                depth: "deep",
                outputType: "structured",
                structuredOutputSchema: '{"type":"object"}',
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(deepAnswer.usage, {
        credits: { default: 0.055 },
        evidence: { deep_answer: 1 },
    });
});

Deno.test(`${ID} estimate: defaults to fast searchResults, one line per cell`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { body: { q: "x" } }), {
        credits: { default: 0.005 },
        evidence: { search: 1 },
    });
    assertEquals(
        await estimateEndpoint(unit, {
            body: { q: "x", depth: "flash", outputType: "sourcedAnswer" },
        }),
        { credits: { default: 0.006 }, evidence: { answer: 1 } },
    );
    assertEquals(
        await estimateEndpoint(unit, { body: { q: "x", depth: "deep" } }),
        { credits: { default: 0.05 }, evidence: { deep_search: 1 } },
    );
});

Deno.test(`${ID} finds nothing (synthetic): charged like any search`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { q: "a question no page answers" } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-empty.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { results: [] });
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { search: 1 },
    });
});

Deno.test(`${ID} refused key (recorded 401): a neutral 502, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { q: "anything", depth: "standard" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 502);
    assertEquals(result.providerHttpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "PROVIDER_UNAVAILABLE",
        message: "The provider could not run this call right now. You were " +
            "not charged; try again later.",
    });
});

Deno.test(`${ID}: strict body — unknown keys and bad enums never reach the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const bodies: Json[] = [
        {},
        { q: "x", query: "x" },
        { q: "x", depth: "turbo" },
        { q: "x", fromDate: "2026/01/01" },
        { q: "x", fromDate: "1970-01-01" },
        { q: "x", toDate: "1969-12-31" },
        { q: "x", toDate: "0999-06-01" },
        { q: "x", maxResults: 21 },
        { q: "x", includeImages: "yes" },
        { q: "x", structuredOutputSchema: { properties: {} } },
        { q: "x", tune: { rules: [{ action: "boost", pattern: "a.com" }] } },
    ];
    for (const body of bodies) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    // passing near-twins: ISO dates, the vendor's null dates, and the
    // string spelling of a boolean flag all clear the gate
    const accepted: Json[] = [
        { q: "x", fromDate: "2026-01-01", toDate: "2026-06-30" },
        { q: "x", fromDate: null, toDate: null },
        { q: "x", includeImages: "true" },
        { q: "x", fromDate: "1970-01-02", toDate: "2000-01-01" },
        { q: "x", maxResults: 20, maxTokensPerSnippet: 200 },
        {
            q: "x",
            tune: {
                rules: [{ action: "buff", pattern: "example.com/*", value: 3 }],
            },
        },
    ];
    for (const body of accepted) {
        assertEquals(await estimateEndpoint(unit, { body }), {
            credits: { default: 0.005 },
            evidence: { search: 1 },
        });
    }
});

Deno.test({
    name: `${ID} live (gated on LINKUP_API_KEY)`,
    ignore: liveSkip("linkup"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    q: "deno 2 workspace guide",
                    depth: "fast",
                    maxResults: 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: one priced line, settled in the dollar pool
        assertEquals(Object.keys(result.usage.evidence), ["search"]);
        assertEquals(typeof result.usage.credits.default, "number");
        const results = (result.output as { results: unknown[] }).results;
        assert(Array.isArray(results) && results.length > 0);
    },
});
