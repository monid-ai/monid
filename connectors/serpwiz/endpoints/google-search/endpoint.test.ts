import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "serpwiz#v1/google/search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("serpwiz: compiled urls, flat models, no vendor meter", async () => {
    const bundle = await testBundle();
    const search = bundle.endpoints[ID];
    const maps = bundle.endpoints["serpwiz#v1/google/maps"];
    const origin = "https://api.serpwiz.com";
    assertEquals(search.request.url, `${origin}/v1/google/search`);
    assertEquals(maps.request.url, `${origin}/v1/google/maps`);
    // no meter on the envelope ⇒ no consolidate; flat PER_CALL ⇒ both
    // quantities slots are the one compiler-synthesized entry
    assertEquals(search.usage.consolidate, undefined);
    assertEquals(maps.usage.consolidate, undefined);
    const synthesizedKey = search.usage.evidence.$fn.key;
    assertEquals(search.usage.estimate.$fn.key, synthesizedKey);
    assertEquals(maps.usage.evidence.$fn.key, synthesizedKey);
    assertEquals(maps.usage.estimate.$fn.key, synthesizedKey);
    assertEquals(
        bundle.fnTable[synthesizedKey].provenance,
        "core#usage.synthesizedEmpty",
    );
});

Deno.test(`${ID} happy (recorded): 1 query, raw page passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: { q: "solid state batteries", gl: "us", hl: "en" },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}search-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // flat PER_CALL: the engine appends CALL 1 and folds $0.0001125
    assertEquals(result.usage, {
        credits: { default: 0.0001125 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.search_term, "solid state batteries");
    const results = output.results as Record<string, unknown>[];
    assertEquals(results.length, 2); // trimmed from 10
    assertEquals(results[0].position, 1);
    assertEquals(typeof results[0].url, "string");
    assert("related_keywords" in output);
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "anything" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    const error = output.error as Record<string, unknown>;
    assertEquals(error.code, "unauthorized");
});

Deno.test(`${ID} schema gate: q required, strict keys, documented bounds`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}provider-error.json`);
    const invalid: Record<string, string | number>[] = [
        {},
        { q: "anything", num: 20 }, // no `num` — 10 per page, use `page`
        { q: "anything", page: 101 },
        { q: "anything", cr: "us" },
        { q: "anything", lr: "en" },
    ];
    for (const queryParams of invalid) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // passing near-twins: the gate is not too wide
    const valid: Record<string, string | number>[] = [
        { q: "anything" },
        { q: "anything", page: 100 },
        { q: "anything", cr: "countryUS" },
        { q: "anything", lr: "lang_en" },
    ];
    for (const queryParams of valid) {
        await estimateEndpoint(unit, { queryParams });
    }
});

Deno.test({
    name: `${ID} live (gated on SERPWIZ_API_KEY)`,
    ignore: liveSkip("serpwiz"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { q: "deno 2 release notes", gl: "us" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const results = (result.output as Record<string, unknown>)
            .results as Record<string, unknown>[];
        assert(Array.isArray(results) && results.length > 0);
        assertEquals(typeof results[0].title, "string");
        assertEquals(typeof results[0].url, "string");
    },
});
