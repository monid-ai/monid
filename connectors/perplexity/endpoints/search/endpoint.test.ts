import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "perplexity#search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

/** Rate table (https://docs.perplexity.ai/docs/getting-started/pricing,
 *  verified 2026-12-03): $5.00 / 1K web, $1.00 / 1K fast. */
const RATE = { web: 0.005, fast: 0.001 };

Deno.test(`${ID} provenance: one endpoint, bearer POST, one usd pool, no consolidate`, async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("perplexity#")
    );
    assertEquals(ids, [ID]);
    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.method, "POST");
    assertEquals(doc.request.url, "https://api.perplexity.ai/search");
    assertEquals(doc.usage.consolidate, undefined);
    assertEquals(Object.keys(doc.usage.credits), ["default"]);
    assertEquals(doc.usage.model.kind, "COMPOSITE");
});

Deno.test(`${ID} wire: bearer auth, search_type defaults to web, body forwarded as given`, async () => {
    const sent: { auth: string | null; body: unknown }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push({
                    auth: new Headers(init?.headers).get("authorization"),
                    body: JSON.parse(String(init?.body)),
                });
                return Promise.resolve(
                    new Response(JSON.stringify({ id: "x", results: [] }), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        body: {
            query: ["a", "b"],
            max_results: 3,
            max_tokens_per_page: 256,
            latitude: 37.7749,
            longitude: -122.4194,
        },
    });
    assertEquals(sent, [{
        auth: "Bearer test-key",
        body: {
            query: ["a", "b"],
            max_results: 3,
            max_tokens_per_page: 256,
            latitude: 37.7749,
            longitude: -122.4194,
            search_type: "web",
        },
    }]);
});

Deno.test(`${ID} happy (recorded): whole usage, output is the vendor body`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}search-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: { query: "deno 2 workspace monorepo guide", max_results: 2 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: RATE.web },
        evidence: { web: 1 },
    });
    // no billing field to strip: the output is the recorded body as is
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals((result.output as { results: unknown[] }).results.length, 2);
});

Deno.test(`${ID} fast (recorded): the fast line, not the web line`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "deno 2 workspace monorepo guide",
                max_results: 2,
                search_type: "fast",
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}search-fast-ok.json`),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: RATE.fast },
        evidence: { fast: 1 },
    });
});

Deno.test(`${ID} query array (recorded): two queries are one search`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}search-multi-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: ["deno workspaces", "deno fmt indent width"],
                max_results: 3,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: RATE.web },
        evidence: { web: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} empty (recorded): results [] bills 0`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                query: "zzqxv qqzzv xxqvz no such page 8f3k2",
                max_results: 2,
                search_domain_filter: ["example.com"],
                search_recency_filter: "hour",
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}search-empty.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { web: 0 } });
    assertEquals((result.output as Record<string, unknown>).results, []);
});

Deno.test(`${ID} provider error (recorded 401): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { query: "anything" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: one search of the requested type`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { body: { query: "q" } }), {
        credits: { default: RATE.web },
        evidence: { web: 1 },
    });
    assertEquals(
        await estimateEndpoint(unit, {
            body: { query: "q", search_type: "fast" },
        }),
        { credits: { default: RATE.fast }, evidence: { fast: 1 } },
    );
});

Deno.test(`${ID} schema gate: near-valid inputs fail, their near-twins pass`, async () => {
    const unit = await testSealedUnit(ID);
    const rejected: Json[] = [
        {},
        { query: "" },
        { query: [] },
        { query: ["a", "b", "c", "d", "e", "f"] },
        { query: "x".repeat(8193) },
        { query: "x", max_results: 0 },
        { query: "x", max_results: 21 },
        { query: "x", search_type: "people" },
        { query: "x", country: "USA" },
        { query: "x", search_language_filter: ["eng"] },
        { query: "x", search_recency_filter: "decade" },
        { query: "x", search_after_date_filter: "2026-03-01" },
        { query: "x", search_domain_filter: Array(201).fill("a.com") },
        { query: "x", max_tokens: 64 },
        { query: "x", max_tokens_per_page: 0 },
        { query: "x", max_tokens_per_page: 1_000_001 },
        { query: "x", max_tokens_per_page: 1.5 },
        { query: "x", latitude: -90.1 },
        { query: "x", latitude: 90.1 },
        { query: "x", longitude: -180.1 },
        { query: "x", longitude: 180.1 },
    ];
    for (const body of rejected) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const passing: Json[] = [
        { query: "x".repeat(8192) },
        { query: ["a", "b", "c", "d", "e"] },
        { query: "x", max_results: 1 },
        { query: "x", max_results: 20 },
        { query: "x", max_tokens_per_page: 1 },
        { query: "x", max_tokens_per_page: 1_000_000 },
        { query: "x", search_type: "fast" },
        { query: "x", country: "US" },
        { query: "x", latitude: -90, longitude: -180 },
        { query: "x", latitude: 90, longitude: 180 },
        { query: "x", latitude: 37.7749, longitude: -122.4194 },
        { query: "x", search_language_filter: ["en"] },
        { query: "x", search_recency_filter: "year" },
        { query: "x", search_after_date_filter: "3/1/2026" },
        { query: "x", last_updated_before_filter: "03/01/2026" },
        { query: "x", search_domain_filter: Array(200).fill("-a.com") },
        { query: "x", display_server_time: true },
        { query: "x", snapshot_as_of: "2026-11-01T00:00:00Z" },
    ];
    for (const body of passing) {
        const usage = await estimateEndpoint(unit, { body });
        assertEquals(
            Object.keys(usage.evidence).length,
            1,
            JSON.stringify(body),
        );
    }
});

Deno.test(`${ID} schema gate: date, code and snapshot formats, with near-twins`, async () => {
    const unit = await testSealedUnit(ID);
    const rejected: Json[] = [
        { query: "x", search_after_date_filter: "99/99/2026" },
        { query: "x", search_before_date_filter: "13/01/2026" },
        { query: "x", last_updated_after_filter: "12/32/2026" },
        { query: "x", last_updated_before_filter: "0/10/2026" },
        { query: "x", country: "12" },
        { query: "x", country: "U1" },
        { query: "x", search_language_filter: ["12"] },
        { query: "x", search_language_filter: ["en", "e1"] },
        { query: "x", snapshot_as_of: "last week" },
        { query: "x", snapshot_as_of: "2026-11-01" },
        { query: "x", snapshot_as_of: "2026-11-01T00:00:00" },
        { query: "x", snapshot_as_of: "2026-02-30T00:00:00Z" },
    ];
    for (const body of rejected) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const passing: Json[] = [
        { query: "x", search_after_date_filter: "12/31/2026" },
        { query: "x", search_before_date_filter: "1/1/2026" },
        { query: "x", last_updated_after_filter: "10/09/2026" },
        { query: "x", country: "us" },
        { query: "x", search_language_filter: ["EN", "fr"] },
        { query: "x", snapshot_as_of: "2026-11-01T00:00:00-07:00" },
        { query: "x", snapshot_as_of: "2026-11-01T00:00:00.5+05:30" },
    ];
    for (const body of passing) {
        assertEquals(
            await estimateEndpoint(unit, { body }),
            { credits: { default: RATE.web }, evidence: { web: 1 } },
            JSON.stringify(body),
        );
    }
});

Deno.test(`${ID} schema gate: a query parameter is INVALID_INPUT before any request`, async () => {
    let calls = 0;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => {
                calls++;
                return Promise.resolve(
                    new Response(JSON.stringify({ id: "x", results: [] }), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await assertRejects(
        () =>
            loaded.run({
                queryParams: { max_results: "1" },
                body: { query: "x" },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(calls, 0);
    // near-twin: the same request with no query parameter reaches the wire
    await loaded.run({ queryParams: {}, body: { query: "x" } });
    assertEquals(calls, 1);
});

Deno.test({
    name: `${ID} live (gated on PERPLEXITY_API_KEY)`,
    ignore: liveSkip("perplexity"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    query: "deno 2 workspace monorepo guide",
                    max_results: 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: ranked results with a title, url and snippet
        assertEquals(Object.keys(result.usage.evidence), ["web"]);
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.id, "string");
        const results = output.results as Record<string, unknown>[];
        assert(Array.isArray(results) && results.length > 0);
        for (const r of results) {
            assertEquals(typeof r.title, "string");
            assertEquals(typeof r.url, "string");
            assertEquals(typeof r.snippet, "string");
        }
    },
});
