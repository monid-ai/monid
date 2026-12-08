import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const syncInputs: Record<string, Record<string, Json>> = {
    search: { query: "quantum error correction", max_num_results: 2 },
    contents: {
        urls: ["https://example.com", "https://example.org"],
        summary: true,
    },
};

const ALL_VALYU_IDS = [
    "valyu#v1/contents",
    "valyu#v1/deepresearch/tasks",
    "valyu#v1/deepresearch/tasks/{id}/cancel",
    "valyu#v1/deepresearch/tasks/{id}/delete",
    "valyu#v1/deepresearch/tasks/{id}/edit",
    "valyu#v1/deepresearch/tasks/{id}/edits",
    "valyu#v1/deepresearch/tasks/{id}/edits/{edit_id}",
    "valyu#v1/deepresearch/tasks/{id}/public",
    "valyu#v1/deepresearch/tasks/{id}/share",
    "valyu#v1/deepresearch/tasks/{id}/share/update",
    "valyu#v1/deepresearch/tasks/{id}/status",
    "valyu#v1/deepresearch/tasks/{id}/update",
    "valyu#v1/deepresearch/tasks/{id}/versions",
    "valyu#v1/deepresearch/tasks/{id}/versions/{n}/restore",
    "valyu#v1/search",
];

const FREE_DEEPRESEARCH_IDS = [
    "valyu#v1/deepresearch/tasks/{id}/cancel",
    "valyu#v1/deepresearch/tasks/{id}/delete",
    "valyu#v1/deepresearch/tasks/{id}/edit",
    "valyu#v1/deepresearch/tasks/{id}/edits",
    "valyu#v1/deepresearch/tasks/{id}/edits/{edit_id}",
    "valyu#v1/deepresearch/tasks/{id}/public",
    "valyu#v1/deepresearch/tasks/{id}/share",
    "valyu#v1/deepresearch/tasks/{id}/share/update",
    "valyu#v1/deepresearch/tasks/{id}/status",
    "valyu#v1/deepresearch/tasks/{id}/update",
    "valyu#v1/deepresearch/tasks/{id}/versions",
    "valyu#v1/deepresearch/tasks/{id}/versions/{n}/restore",
];

function responseBody(fixture: Fixture): Record<string, Json> {
    return fixture.calls[0].res.body as Record<string, Json>;
}

Deno.test("valyu: catalog provenance, shared auth, meters, and lifecycles", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("valyu#")
    ).sort();
    assertEquals(ids, ALL_VALYU_IDS);

    const search = bundle.endpoints["valyu#v1/search"];
    const contents = bundle.endpoints["valyu#v1/contents"];
    const tasks = bundle.endpoints["valyu#v1/deepresearch/tasks"];
    const edit = bundle.endpoints["valyu#v1/deepresearch/tasks/{id}/edit"];

    // Every Valyu endpoint shares one interned x-api-key auth fn.
    for (const id of ALL_VALYU_IDS) {
        assertEquals(
            bundle.endpoints[id].auth.inject.$fn.key,
            search.auth.inject.$fn.key,
            id,
        );
    }

    // Search and Contents inherit provider consolidate & evidence.
    assertEquals(
        search.usage.consolidate?.$fn.key,
        contents.usage.consolidate?.$fn.key,
    );
    assertEquals(
        search.usage.evidence.$fn.key,
        contents.usage.evidence.$fn.key,
    );

    // Every billable endpoint uses the USD nanodollar rate card.
    for (const doc of [search, contents, tasks]) {
        assertEquals(doc.usage.credits, { default: { label: "US dollars" } });
        assertEquals(doc.usage.model.kind, "PER_UNIT");
        assertEquals(
            "consumes" in doc.usage.model && doc.usage.model.consumes,
            { credit: "default", amount: 0.000000001 },
        );
    }

    // Every FREE DeepResearch endpoint shares one interned no-op consolidate
    // and one interned no-op evidence fn.
    const freeDoc = bundle.endpoints["valyu#v1/deepresearch/tasks/{id}/status"];
    const freeConsolidateKey = freeDoc.usage.consolidate?.$fn.key;
    const freeEvidenceKey = freeDoc.usage.evidence.$fn.key;
    assert(freeConsolidateKey);
    assert(freeEvidenceKey);
    for (const id of FREE_DEEPRESEARCH_IDS) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.model.kind, "FREE", id);
        assertEquals(doc.usage.consolidate?.$fn.key, freeConsolidateKey, id);
        assertEquals(doc.usage.evidence.$fn.key, freeEvidenceKey, id);
    }

    // Only the two async endpoints carry lifecycles; sync endpoints stay declarative.
    assert(
        tasks.lifecycle?.start && tasks.lifecycle?.poll &&
            tasks.lifecycle?.stop,
    );
    assert(edit.lifecycle?.start && edit.lifecycle?.poll);
    for (const id of ALL_VALYU_IDS) {
        if (
            id === "valyu#v1/deepresearch/tasks" ||
            id === "valyu#v1/deepresearch/tasks/{id}/edit"
        ) continue;
        assertEquals(bundle.endpoints[id].lifecycle, undefined, id);
    }

    // POST /share uses explicit identity disambiguation while targeting the native wire path.
    assertEquals(
        bundle.endpoints["valyu#v1/deepresearch/tasks/{id}/share"].request,
        {
            method: "GET",
            url: "https://api.valyu.ai/v1/deepresearch/tasks/{id}/share",
        },
    );
    assertEquals(
        bundle.endpoints["valyu#v1/deepresearch/tasks/{id}/share/update"]
            .request,
        {
            method: "POST",
            url: "https://api.valyu.ai/v1/deepresearch/tasks/{id}/share",
        },
    );
});

for (const endpoint of ["search", "contents"]) {
    Deno.test(`valyu#v1/${endpoint}: actual wire auth and JSON; receipt stripped exactly`, async () => {
        const unit = await testSealedUnit(`valyu#v1/${endpoint}`);
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-${endpoint}-ok.json`,
        );
        let calls = 0;
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (url, init) => {
                    calls++;
                    assertEquals(
                        String(url),
                        `https://api.valyu.ai/v1/${endpoint}`,
                    );
                    assertEquals(init?.method, "POST");
                    const headers = new Headers(init?.headers);
                    assertEquals(headers.get("x-api-key"), "test-key");
                    assertEquals(headers.get("authorization"), null);
                    assertEquals(
                        headers.get("content-type"),
                        "application/json",
                    );
                    assertEquals(
                        JSON.parse(String(init?.body)),
                        syncInputs[endpoint],
                    );
                    return Promise.resolve(
                        Response.json(fixture.calls[0].res.body),
                    );
                },
            }),
        });
        const loaded = await engine.load(unit);
        const result = await loaded.run({ body: syncInputs[endpoint] });
        assertEquals(calls, 1);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const cost = endpoint === "search" ? 0.0009375 : 0.0075;
        assertEquals(result.usage, {
            credits: { default: cost },
            evidence: { CREDIT: Math.round(cost * 1_000_000_000) },
        });
        const output = result.output as Record<string, Json>;
        const receipt = endpoint === "search"
            ? "total_deduction_dollars"
            : "total_cost_dollars";
        const expected = { ...responseBody(fixture) };
        delete expected[receipt];
        assertEquals(output, expected);
        assertEquals(receipt in output, false);
        assertEquals(
            (output.results as Record<string, Json>[])[0].price,
            endpoint === "search" ? 0.000625 : 0.00125,
        );
    });

    Deno.test(`valyu#v1/${endpoint}: missing receipt derives per-result prices; zero wins`, async () => {
        const unit = await testSealedUnit(`valyu#v1/${endpoint}`);
        const receipt = endpoint === "search"
            ? "total_deduction_dollars"
            : "total_cost_dollars";
        for (const reported of [undefined, 0, 0.0000004]) {
            const fixture = await loadFixture(
                `${fixturesDir}synthetic-${endpoint}-ok.json`,
            );
            const body = responseBody(fixture);
            if (reported === undefined) delete body[receipt];
            else body[receipt] = reported;
            const result = await runEndpoint({
                unit,
                input: { body: syncInputs[endpoint] },
                mode: "replay",
                fixture,
            });
            const cost = reported ??
                (endpoint === "search" ? 0.0009375 : 0.0075);
            if (cost > 0) {
                assertAlmostEquals(result.usage.credits.default, cost, 1e-9);
            } else {
                assertEquals(result.usage.credits, {});
            }
            assertEquals(result.usage.evidence, {
                CREDIT: Math.round(cost * 1_000_000_000),
            });
        }
    });

    Deno.test(`valyu#v1/${endpoint}: HTTP provider errors never bill`, async () => {
        const unit = await testSealedUnit(`valyu#v1/${endpoint}`);
        for (const status of [400, 401, 402, 403, 429, 500]) {
            const fixture = await loadFixture(
                `${fixturesDir}synthetic-provider-error.json`,
            );
            fixture.calls[0].res.status = status;
            const result = await runEndpoint({
                unit,
                input: { body: syncInputs[endpoint] },
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, status);
            assertEquals(result.isProviderError, true);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(result.output, fixture.calls[0].res.body);
        }
    });

    Deno.test(`valyu#v1/${endpoint}: invalid cost receipt fails closed`, async () => {
        const unit = await testSealedUnit(`valyu#v1/${endpoint}`);
        for (const receipt of [-1, "0.01", null]) {
            const fixture = await loadFixture(
                `${fixturesDir}synthetic-${endpoint}-ok.json`,
            );
            const key = endpoint === "search"
                ? "total_deduction_dollars"
                : "total_cost_dollars";
            responseBody(fixture)[key] = receipt;
            await assertRejects(
                () =>
                    runEndpoint({
                        unit,
                        input: { body: syncInputs[endpoint] },
                        mode: "replay",
                        fixture,
                    }),
                Error,
                "FN_CONTRACT",
            );
        }
    });
}

Deno.test("valyu#v1/search: partial and empty results preserve warnings and actual cost", async () => {
    const unit = await testSealedUnit("valyu#v1/search");
    for (const empty of [false, true]) {
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-search-ok.json`,
        );
        fixture.calls[0].res.status = 206;
        const body = responseBody(fixture);
        body.error = "Some sources could not be searched";
        body.warnings = ["Source unavailable"];
        if (empty) {
            body.results = [];
            body.total_deduction_dollars = 0;
            body.results_by_source = {};
            body.total_characters = 0;
        }
        const result = await runEndpoint({
            unit,
            input: { body: syncInputs.search },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 206);
        assertEquals(result.isProviderError, false);
        assertEquals(
            result.usage.credits,
            empty ? {} : { default: 0.0009375 },
        );
        assertEquals(
            (result.output as Record<string, Json>).warnings,
            body.warnings,
        );
    }
});

Deno.test("valyu#v1/contents: partial success charges only successful URLs; 422 bills zero", async () => {
    const unit = await testSealedUnit("valyu#v1/contents");
    for (const receiptPresent of [true, false]) {
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-contents-partial.json`,
        );
        const body = responseBody(fixture);
        if (!receiptPresent) {
            delete body.total_cost_dollars;
            // A failed or not_found URL's price must never become fallback usage.
            (body.results as Record<string, Json>[])[1].price = 1;
        }
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    urls: [
                        "https://example.com",
                        "https://example.org/unavailable",
                    ],
                },
            },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 206);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: 0.00125 },
            evidence: { CREDIT: 1_250_000 },
        });
        assertEquals((result.output as Record<string, Json>).urls_failed, 1);
    }

    // Missing receipt when AI summary fails charges only the $0.00125 base.
    const failedSummaryFixture = await loadFixture(
        `${fixturesDir}synthetic-contents-ok.json`,
    );
    const failedSummaryBody = responseBody(failedSummaryFixture);
    delete failedSummaryBody.total_cost_dollars;
    (failedSummaryBody.results as Record<string, Json>[])[1].summary_success =
        false;
    const partialSummary = await runEndpoint({
        unit,
        input: { body: syncInputs.contents },
        mode: "replay",
        fixture: failedSummaryFixture,
    });
    assertEquals(partialSummary.usage, {
        credits: { default: 0.005 },
        evidence: { CREDIT: 5_000_000 },
    });

    const fixture = await loadFixture(
        `${fixturesDir}synthetic-contents-partial.json`,
    );
    fixture.calls[0].res.status = 422;
    const body = responseBody(fixture);
    body.success = false;
    body.urls_processed = 0;
    body.urls_failed = 2;
    body.results = [];
    delete body.total_cost_dollars;
    const result = await runEndpoint({
        unit,
        input: { body: syncInputs.contents },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, body);
});

Deno.test("valyu: Search has no fabricated quote; Contents estimates $0.00125 / $0.00375 per unique URL", async () => {
    const search = await testSealedUnit("valyu#v1/search");
    assertEquals(
        await estimateEndpoint(search, {
            body: { query: "x", max_price: 20, response_length: "max" },
        }),
        { credits: {}, evidence: {} },
    );
    const contents = await testSealedUnit("valyu#v1/contents");
    for (
        const summary of [undefined, false, true, "Summarize", "", {
            type: "object",
            properties: { name: { type: "string" } },
        }]
    ) {
        const body = {
            urls: [
                "https://example.com",
                "https://example.org",
                "https://example.com",
            ],
            ...(summary !== undefined ? { summary } : {}),
        };
        const withSummary = summary !== undefined && summary !== false;
        const cost = withSummary ? 0.0075 : 0.0025;
        const est = await estimateEndpoint(contents, { body });
        assertAlmostEquals(est.credits.default, cost, 1e-9);
        assertEquals(est.evidence, {
            CREDIT: withSummary ? 7_500_000 : 2_500_000,
        });
    }
});

Deno.test("valyu#v1/search: compiled schema bounds, filters, scope_policy, image links, hls_coverage", async () => {
    const unit = await testSealedUnit("valyu#v1/search");
    const bad: Json[] = [
        {},
        { query: "" },
        { query: "x", max_num_results: 0 },
        { query: "x", max_num_results: 21 },
        { query: "x", max_num_results: 1.5 },
        { query: "x", max_price: 0 },
        { query: "x", relevance_threshold: 1.1 },
        { query: "x", search_type: "academic" },
        { query: "x", response_length: 0 },
        { query: "x", response_length: "tiny" },
        { query: "x", instructions: "x".repeat(501) },
        { query: "x", country_code: "United States" },
        { query: "x", source_biases: { "example.com": 6 } },
        { query: "x", historical_cache: "only" },
        { query: "x", historical_cache_strict: "strict" },
        { query: "x", start_date: "yesterday" },
        { query: "x", start_date: "20261" },
        { query: "x", scope_policy: "mandatory" },
        { query: "x", include_image_links: "no" },
        { query: "x", hls_coverage: "all" },
        { query: "x", async: true },
    ];
    for (const body of bad) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const good: Json[] = [
        { query: "x" },
        { query: "x", max_num_results: 1 },
        { query: "x", max_num_results: 20 },
        {
            query: "x",
            response_length: 1,
            relevance_threshold: 0,
            source_biases: null,
        },
        {
            query: "x",
            response_length: "max",
            source_biases: { "example.com": -5 },
            instructions: "x".repeat(500),
            include_image_links: false,
        },
        {
            query: "x",
            historical_cache: true,
            historical_cache_strict: "only",
            start_date: "2026-01-01T12:30:00Z",
            end_date: "2026-01-02T12:30:00+01:00",
        },
        {
            query: "x",
            search_type: "proprietary",
            included_sources: ["valyu/valyu-pubmed", "wiley/wiley-hls"],
            excluded_sources: [],
            scope_policy: "strict",
            include_abstracts: true,
            hls_coverage: "increased_coverage",
        },
        {
            query: "x",
            search_type: "news",
            country_code: "US",
            start_date: "2024",
            end_date: "2026-02-01",
            url_only: true,
        },
        {
            query: "x",
            search_type: "web",
            fast_mode: true,
            is_tool_call: false,
            max_price: 20,
        },
    ];
    for (const body of good) {
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-search-ok.json`,
        );
        const result = await runEndpoint({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, false, JSON.stringify(body));
    }
});

Deno.test("valyu#v1/contents: compiled schema is sync-only, bounded, with cache and image options", async () => {
    const unit = await testSealedUnit("valyu#v1/contents");
    const urls = ["https://example.com"];
    const bad: Json[] = [
        {},
        { urls: [] },
        { urls: ["not-a-url"] },
        { urls: ["ftp://example.com"] },
        { urls: ["https://"] },
        { urls: ["https://not a host"] },
        { urls: Array(11).fill("https://example.com") },
        { urls, async: true },
        { urls, webhook_url: "https://example.com/webhook" },
        { urls, unknown_option: true },
        { urls, summary: "x".repeat(501) },
        { urls, summary: 1 },
        { urls, extract_effort: "low" },
        { urls, max_price_dollars: 0 },
        { urls, response_length: 0 },
        { urls, max_age: -1 },
        { urls, max_age: 2_592_001 },
        { urls, max_age: 1.5 },
        { urls, historical_cache_strict: "strict" },
        { urls, start_date: "yesterday" },
        { urls, include_image_links: "false" },
    ];
    for (const body of bad) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const good: Json[] = [
        { urls },
        { urls, async: false },
        { urls: Array(10).fill("http://example.com") },
        { urls, summary: false, response_length: "max", max_age: 0 },
        { urls, summary: true, max_age: 2_592_000, include_image_links: false },
        {
            urls,
            summary: "x".repeat(500),
            extract_effort: "high",
            screenshot: true,
        },
        {
            urls,
            start_date: "2024",
            end_date: "2026-07-24",
            historical_cache: true,
            historical_cache_strict: "only",
        },
        {
            urls,
            summary: {
                type: "object",
                properties: { title: { type: "string" } },
                required: ["title"],
            },
            max_price_dollars: 0.1,
            response_length: 1,
        },
    ];
    for (const body of good) {
        const fixture = await loadFixture(
            `${fixturesDir}synthetic-contents-ok.json`,
        );
        const result = await runEndpoint({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, false, JSON.stringify(body));
    }
});

Deno.test("valyu#v1/deepresearch/tasks/{id}/status: FREE read preserves cost provenance and supports ?version=N", async () => {
    const unit = await testSealedUnit(
        "valyu#v1/deepresearch/tasks/{id}/status",
    );
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-deepresearch-status-ok.json`,
    );
    let seenUrl = "";
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url, init) => {
                seenUrl = String(url);
                assertEquals(init?.method, "GET");
                assertEquals(
                    new Headers(init?.headers).get("x-api-key"),
                    "test-key",
                );
                return Promise.resolve(
                    Response.json(fixture.calls[0].res.body),
                );
            },
        }),
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        pathParams: { id: "dr_synth_01" },
        queryParams: { version: 1 },
    });
    assertEquals(
        seenUrl,
        "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/status?version=1",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // Cost fields stay untouched on status reads (no double billing or stripping).
    assertEquals(result.output, fixture.calls[0].res.body);

    // Schema gates: reject invalid version or empty id.
    for (
        const bad of [
            { pathParams: { id: "" } },
            { pathParams: { id: "dr_1" }, queryParams: { version: 0 } },
            { pathParams: { id: "dr_1" }, queryParams: { unknown: 1 } },
        ] as RunInput[]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: bad, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    assertEquals(
        await estimateEndpoint(unit, { pathParams: { id: "dr_1" } }),
        { credits: {}, evidence: {} },
    );
});

Deno.test("valyu: FREE DeepResearch management, edit-read, version, and sharing endpoints", async () => {
    const cases: {
        id: string;
        method: string;
        expectedUrl: string;
        input: RunInput;
        fixtureFile: string;
        badInputs: RunInput[];
    }[] = [
        {
            id: "valyu#v1/deepresearch/tasks/{id}/edits",
            method: "GET",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/edits",
            input: { pathParams: { id: "dr_synth_01" } },
            fixtureFile: "synthetic-deepresearch-edits-ok.json",
            badInputs: [{ pathParams: { id: "" } }],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/edits/{edit_id}",
            method: "GET",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/edits/ed_synth_01",
            input: {
                pathParams: { id: "dr_synth_01", edit_id: "ed_synth_01" },
            },
            fixtureFile: "synthetic-deepresearch-edit-inline.json",
            badInputs: [
                { pathParams: { id: "dr_synth_01", edit_id: "" } },
                { pathParams: { id: "dr_synth_01" } },
            ],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/versions",
            method: "GET",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/versions",
            input: { pathParams: { id: "dr_synth_01" } },
            fixtureFile: "synthetic-deepresearch-versions-ok.json",
            badInputs: [{ pathParams: { id: "" } }],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/versions/{n}/restore",
            method: "POST",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/versions/1/restore",
            input: { pathParams: { id: "dr_synth_01", n: "1" } },
            fixtureFile: "synthetic-deepresearch-action-ok.json",
            badInputs: [
                { pathParams: { id: "dr_synth_01", n: "0" } },
                { pathParams: { id: "dr_synth_01", n: "abc" } },
                { pathParams: { id: "dr_synth_01", n: "-1" } },
            ],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/update",
            method: "POST",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/update",
            input: {
                pathParams: { id: "dr_synth_01" },
                body: { instruction: "Focus on Q3 2026 filings" },
            },
            fixtureFile: "synthetic-deepresearch-action-ok.json",
            badInputs: [
                { pathParams: { id: "dr_synth_01" }, body: {} },
                {
                    pathParams: { id: "dr_synth_01" },
                    body: { instruction: "" },
                },
                {
                    pathParams: { id: "dr_synth_01" },
                    body: { instruction: "ok", extra: true },
                },
            ],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/cancel",
            method: "POST",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/cancel",
            input: { pathParams: { id: "dr_synth_01" } },
            fixtureFile: "synthetic-deepresearch-action-ok.json",
            badInputs: [{ pathParams: { id: "" } }],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/delete",
            method: "DELETE",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/delete",
            input: { pathParams: { id: "dr_synth_01" } },
            fixtureFile: "synthetic-deepresearch-delete-ok.json",
            badInputs: [{ pathParams: { id: "" } }],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/public",
            method: "POST",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/public",
            input: {
                pathParams: { id: "dr_synth_01" },
                body: { public: true },
            },
            fixtureFile: "synthetic-deepresearch-action-ok.json",
            badInputs: [
                { pathParams: { id: "dr_synth_01" }, body: {} },
                { pathParams: { id: "dr_synth_01" }, body: { public: "yes" } },
            ],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/share",
            method: "GET",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/share",
            input: { pathParams: { id: "dr_synth_01" } },
            fixtureFile: "synthetic-deepresearch-share-get-ok.json",
            badInputs: [{ pathParams: { id: "" } }],
        },
        {
            id: "valyu#v1/deepresearch/tasks/{id}/share/update",
            method: "POST",
            expectedUrl:
                "https://api.valyu.ai/v1/deepresearch/tasks/dr_synth_01/share",
            input: {
                pathParams: { id: "dr_synth_01" },
                body: {
                    add: ["analyst@example.com"],
                    remove: ["@old.example.org"],
                    notify: false,
                    shared_by: "Research Team",
                },
            },
            fixtureFile: "synthetic-deepresearch-action-ok.json",
            badInputs: [
                { pathParams: { id: "dr_synth_01" }, body: {} },
                { pathParams: { id: "dr_synth_01" }, body: { add: [] } },
                { pathParams: { id: "dr_synth_01" }, body: { notify: true } },
                {
                    pathParams: { id: "dr_synth_01" },
                    body: { add: ["a@b.com"], shared_by: "x".repeat(81) },
                },
            ],
        },
    ];

    for (const c of cases) {
        const unit = await testSealedUnit(c.id);
        const fixture = await loadFixture(`${fixturesDir}${c.fixtureFile}`);
        let calls = 0;
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (url, init) => {
                    calls++;
                    assertEquals(String(url), c.expectedUrl, c.id);
                    assertEquals(init?.method, c.method, c.id);
                    assertEquals(
                        new Headers(init?.headers).get("x-api-key"),
                        "test-key",
                        c.id,
                    );
                    if (c.input.body !== undefined) {
                        assertEquals(
                            JSON.parse(String(init?.body)),
                            c.input.body,
                            c.id,
                        );
                    }
                    return Promise.resolve(
                        Response.json(fixture.calls[0].res.body),
                    );
                },
            }),
        });
        const loaded = await engine.load(unit);
        const ok = await loaded.run(c.input);
        assertEquals(calls, 1, c.id);
        assertEquals(ok.httpStatus, 200, c.id);
        assertEquals(ok.isProviderError, false, c.id);
        assertEquals(ok.usage, { credits: {}, evidence: {} }, c.id);
        assertEquals(ok.output, fixture.calls[0].res.body, c.id);

        // Provider error settles zero usage.
        const errFixture = await loadFixture(
            `${fixturesDir}synthetic-deepresearch-error.json`,
        );
        errFixture.calls[0].req.method = c.method as
            | "GET"
            | "POST"
            | "DELETE";
        errFixture.calls[0].req.url = c.expectedUrl;
        const errRes = await runEndpoint({
            unit,
            input: c.input,
            mode: "replay",
            fixture: errFixture,
        });
        assertEquals(errRes.httpStatus, 404, c.id);
        assertEquals(errRes.isProviderError, true, c.id);
        assertEquals(errRes.usage, { credits: {}, evidence: {} }, c.id);

        // Schema gates.
        for (const bad of c.badInputs) {
            await assertRejects(
                () => runEndpoint({ unit, input: bad, mode: "replay" }),
                Error,
                "INVALID_INPUT",
                `${c.id}: ${JSON.stringify(bad)}`,
            );
        }
        assertEquals(
            await estimateEndpoint(unit, c.input),
            { credits: {}, evidence: {} },
            c.id,
        );
    }

    // share/update accepts empty remove alongside non-empty add (and vice versa).
    const shareUpdate = await testSealedUnit(
        "valyu#v1/deepresearch/tasks/{id}/share/update",
    );
    assertEquals(
        await estimateEndpoint(shareUpdate, {
            pathParams: { id: "dr_synth_01" },
            body: { add: ["analyst@example.com"], remove: [] },
        }),
        { credits: {}, evidence: {} },
    );
    assertEquals(
        await estimateEndpoint(shareUpdate, {
            pathParams: { id: "dr_synth_01" },
            body: { add: [], remove: ["@old.example.org"] },
        }),
        { credits: {}, evidence: {} },
    );
});

for (const endpoint of ["search", "contents"]) {
    Deno.test({
        name: `valyu#v1/${endpoint} live (gated on VALYU_API_KEY)`,
        ignore: liveSkip("valyu"),
        fn: async () => {
            const unit = await testSealedUnit(`valyu#v1/${endpoint}`);
            const body: Json = endpoint === "search"
                ? {
                    query: "Deno TypeScript runtime",
                    search_type: "web",
                    max_num_results: 1,
                }
                : { urls: ["https://example.com"] };
            const result = await runEndpoint({
                unit,
                input: { body },
                mode: "live",
            });
            assertEquals(result.isProviderError, false);
            const output = result.output as Record<string, Json>;
            assert(Array.isArray(output.results));
            assertEquals("total_deduction_dollars" in output, false);
            assertEquals("total_cost_dollars" in output, false);
            assertEquals(typeof result.usage.evidence.CREDIT, "number");
        },
    });
}
