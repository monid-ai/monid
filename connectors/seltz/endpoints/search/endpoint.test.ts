import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("seltz: exactly search and fetch, on the vendor's URLs", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("seltz#")
    ).sort();
    assertEquals(ids, ["seltz#v1/fetch", "seltz#v1/search"]);
    const search = bundle.endpoints["seltz#v1/search"];
    assertEquals(search.request.method, "POST");
    assertEquals(search.request.url, "https://api.seltz.ai/v1/search");
    assertEquals(search.usage.credits.default.label, "US dollars");
});

Deno.test("seltz#v1/search (synthetic): default tier is pro, $0.003", async () => {
    const unit = await testSealedUnit("seltz#v1/search");
    const fixture = await loadFixture(`${fixturesDir}synthetic-search-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: { query: "solid-state battery suppliers", max_results: 2 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.003 },
        evidence: { pro_search: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals((output.documents as unknown[]).length, 2);
});

Deno.test("seltz#v1/search (synthetic): tier base is $0.001", async () => {
    const unit = await testSealedUnit("seltz#v1/search");
    const fixture = await loadFixture(`${fixturesDir}synthetic-search-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { query: "x", tier: "base" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { base_search: 1 },
    });
});

Deno.test("seltz#v1/search (synthetic): tier spellings bill as the vendor reads them", async () => {
    const unit = await testSealedUnit("seltz#v1/search");
    const fixture = await loadFixture(`${fixturesDir}synthetic-search-ok.json`);
    const cases: [Json, string, number][] = [
        [" Base ", "base_search", 0.001],
        ["BASE", "base_search", 0.001],
        ["PRO", "pro_search", 0.003],
        [null, "pro_search", 0.003],
    ];
    for (const [tier, line, price] of cases) {
        const result = await runEndpoint({
            unit,
            input: { body: { query: "x", tier } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, {
            credits: { default: price },
            evidence: { [line]: 1 },
        }, JSON.stringify(tier));
    }
});

Deno.test("seltz#v1/search (synthetic): a search with no documents is billed", async () => {
    const unit = await testSealedUnit("seltz#v1/search");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-search-empty.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { query: "zzqxv no such page" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.003 },
        evidence: { pro_search: 1 },
    });
});

Deno.test("seltz#v1/search (synthetic 401): data, zero usage", async () => {
    const unit = await testSealedUnit("seltz#v1/search");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { query: "x" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("seltz#v1/search: input gates", async () => {
    const unit = await testSealedUnit("seltz#v1/search");
    const fixture = await loadFixture(`${fixturesDir}synthetic-search-ok.json`);
    const rejected: Json[] = [
        {},
        { query: "" },
        { query: "   " },
        { query: "x", tier: "ultra" },
        { query: "x", scope: "images" },
        { query: "x", tier: "base pro" },
        { query: "x", max_results: -1 },
        { query: "x", include_domain: ["example.com"] },
        { query: "x", api_key: "not-allowed-here" },
        { query: "x", fields: { snippets: { max_tokens: 511 } } },
        { query: "x", fields: { snippet: true } },
        { query: "x", fields: { properties: ["company..name"] } },
        { query: "x", fields: { content: { max_characters_per_result: 99 } } },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const accepted: Record<string, Json>[] = [
        { query: "x", scope: "news", from_date: "now-7d" },
        { query: "x", max_results: 0 },
        { query: "x", max_results: 1001 },
        {
            query: "x",
            scope: null,
            tier: null,
            max_results: null,
            from_date: null,
            to_date: null,
            fields: null,
        },
        { query: "x", scope: "financial-reports", max_results: 1000 },
        { query: "x", include_domains: ["sec.gov"], tier: "base" },
        { query: "x", fields: { snippets: true } },
        { query: "x", fields: { snippets: { max_tokens: 512 } } },
        {
            query: "x",
            fields: {
                content: { max_characters_per_result: 100 },
                properties: ["company.name"],
            },
        },
    ];
    // The replay fixture matches on method and URL only, so record the body
    // that reaches the wire: every accepted field, nulls included, is sent.
    const sent: Json[] = [];
    const response = fixture.calls[0].res;
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    Response.json(response.body, { status: response.status }),
                );
            },
        }),
    }).load(unit);
    for (const body of accepted) {
        sent.length = 0;
        const result = await loaded.run({ body });
        assertEquals(result.isProviderError, false, JSON.stringify(body));
        assertEquals(sent, [{ tier: "pro", ...body }]);
    }
});

Deno.test({
    name: "seltz#v1/search live (gated on SELTZ_API_KEY)",
    ignore: liveSkip("seltz"),
    fn: async () => {
        const unit = await testSealedUnit("seltz#v1/search");
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    query: "deno 2 workspace monorepo guide",
                    max_results: 2,
                    tier: "base",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assert(Array.isArray(output.documents), "documents array present");
    },
});
