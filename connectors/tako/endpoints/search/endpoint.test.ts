import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    DATA_SOURCE_DESCRIPTION,
    SOURCES_DESCRIPTION,
    WEB_SOURCE_DESCRIPTION,
} from "./schema/inputs.ts";

const ID = "tako#v3/search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

/** Dollars as whole micro-dollars, so float sums compare exactly. */
const micros = (usd: number | undefined) => Math.round((usd ?? 0) * 1e6);

async function run(fixture: string, body: Json) {
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });
}

/** One 200 answer with `upstream` as its body. */
async function answer(upstream: Json, body: Json) {
    const fixture: Fixture = {
        name: "in-memory",
        description: "A test's own answer.",
        calls: [{
            req: { method: "POST", url: "{{request.url}}" },
            res: { status: 200, body: upstream },
        }],
    };
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture,
    });
}

/** A recorded answer's body, with `usage` removed (no receipt). */
async function withoutUsage(fixture: string): Promise<Record<string, Json>> {
    const { calls } = await loadFixture(`${chains}${fixture}`);
    const { usage: _usage, ...rest } = calls[0].res.body as Record<
        string,
        Json
    >;
    return rest;
}

const INLINE = { query: "q", sources: { data: { include_contents: true } } };

/** Web results with inlined text: their `cost` is the price of a later
 *  export, not a charge. Built by hand: not recorded in the drill. */
const INLINED_WEB_RESULTS = Array.from({ length: 20 }, (_, i) => ({
    title: `Page ${i}`,
    url: `https://example.com/${i}`,
    content: { delivery: "inline", cost: 0.001 },
}));

Deno.test("tako#v3/search bills Tako's receipt and strips usage from the output", async () => {
    const cases: Array<[string, Json, number, Record<string, number>]> = [
        ["recorded-search-fast.json", { query: "q" }, 0.007, { call: 1 }],
        ["recorded-search-variable-cost.json", { query: "q" }, 0.015, {
            call: 1,
            metered: 800,
        }],
        ["recorded-search-over-cap.json", { query: "q" }, 0.007, { call: 1 }],
        ["recorded-search-inline-rows.json", INLINE, 0.0302, {
            call: 1,
            metered: 2_320,
        }],
        ["recorded-search-deep.json", { query: "q", effort: "deep" }, 0.012, {
            call: 1,
            deep: 1,
        }],
        ["recorded-search-empty.json", { query: "q" }, 0.007, { call: 1 }],
    ];
    for (const [fixture, body, receipt, evidence] of cases) {
        const result = await run(fixture, body);
        assertEquals(result.isProviderError, false, fixture);
        assertEquals(
            result.usage,
            { credits: { default: receipt }, evidence },
            fixture,
        );
        // the recorded answer, every card and web result, less `usage`
        assertEquals(result.output, await withoutUsage(fixture), fixture);
    }
});

Deno.test("tako#v3/search provider error is zero-billed data", async () => {
    const result = await run("synthetic-unauthorized.json", { query: "q" });

    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("tako#v3/search bills a receipt below the base price as is", async () => {
    const { calls } = await loadFixture(`${chains}recorded-search-fast.json`);
    const cheaper = {
        ...(calls[0].res.body as Record<string, Json>),
        usage: { total_cost_usd: 0.005, compute: { cost_usd: 0.005 } },
    };
    const result = await answer(cheaper, { query: "q" });

    assertEquals(result.usage.credits, { default: 0.005 });
    assertEquals(micros(result.usage.mismatch?.derived.default), 7_000);
});

Deno.test("tako#v3/search bills nothing for a $0 receipt", async () => {
    const { calls } = await loadFixture(`${chains}recorded-search-fast.json`);
    const free = {
        ...(calls[0].res.body as Record<string, Json>),
        usage: { total_cost_usd: 0 },
    };
    const result = await answer(free, { query: "q" });

    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("tako#v3/search without a receipt bills the base price plus the delivered cards, never quotes or web results", async () => {
    const inlineRows = await withoutUsage("recorded-search-inline-rows.json");
    const cases: Array<[string, Json, Json, number]> = [
        // Quote items carry a price, not a charge.
        [
            "quotes",
            await withoutUsage("recorded-search-fast.json"),
            { query: "q" },
            7_000,
        ],
        ["inline cards", inlineRows, INLINE, 30_200],
        // Per-unit data is only in the receipt: billed short.
        [
            "per-unit card",
            await withoutUsage("recorded-search-variable-cost.json"),
            { query: "q" },
            7_000,
        ],
        [
            "deep",
            await withoutUsage("recorded-search-deep.json"),
            { query: "q", effort: "deep" },
            12_000,
        ],
        // `output_settings.flat_results`: only `type: "data"` items count.
        // Built from the recorded cards: flat results were not recorded in
        // the drill.
        [
            "flat results",
            {
                cards: [],
                web_results: [],
                results: [
                    ...(inlineRows.cards as Json[]).map((card) => ({
                        ...(card as Record<string, Json>),
                        type: "data",
                    })),
                    ...INLINED_WEB_RESULTS.map((web) => ({
                        ...web,
                        type: "web",
                    })),
                ],
            },
            INLINE,
            30_200,
        ],
        [
            "inlined web text",
            {
                cards: [],
                web_results: INLINED_WEB_RESULTS,
            },
            { query: "q" },
            7_000,
        ],
    ];
    for (const [label, upstream, body, paid] of cases) {
        const result = await answer(upstream, body);
        assertEquals(micros(result.usage.credits.default), paid, label);
    }
});

Deno.test("tako#v3/search bills nothing for a 2xx with neither a receipt nor a result list", async () => {
    const bodies: Json[] = [{}, { request_id: "r" }, [], "text", null];
    for (const upstream of bodies) {
        const result = await answer(upstream, { query: "q" });
        assertEquals(
            result.usage,
            { credits: {}, evidence: {} },
            JSON.stringify(upstream),
        );
    }
});

Deno.test("tako#v3/search holds the base price, the deep line, the per-unit cap and the worst case of inlined rows", async () => {
    const unit = await testSealedUnit(ID);
    const inline = (data: Json, effort?: string) => ({
        query: "q",
        ...(effort ? { effort } : {}),
        sources: { data: { include_contents: true, ...data as object } },
    });
    const cases: Array<[string, Json, number]> = [
        ["defaults", { query: "q" }, 257_000],
        ["deep", { query: "q", effort: "deep" }, 262_000],
        ["cap 0", {
            query: "q",
            sources: { data: { max_variable_cost_usd: 0 } },
        }, 7_000],
        ["web only", { query: "q", sources: { web: {} } }, 7_000],
        // 4 cards × 20 rows: 0.25 + 0.004 + 0.128.
        ["inline, 4 cards x 20 rows", inline({ count: 4 }), 389_000],
        // Without a count, the effort's card cap: 4 at fast.
        ["inline, no count", inline({}), 389_000],
        // Deep without a count: Tako's 8-card cap × 20 rows, $0.012 +
        // $0.25 + $0.008 + 160 × $0.0016 = $0.526.
        ["deep, inline, no count", inline({}, "deep"), 526_000],
        ["inline, cap 0", inline({ max_variable_cost_usd: 0 }), 139_000],
        // 8 cards × 500 rows asks 4,000; the budget is 2,000 + 160.
        [
            "deep, 8 cards x 500 rows, cap 0",
            inline(
                { count: 8, max_rows: 500, max_variable_cost_usd: 0 },
                "deep",
            ),
            3_476_000,
        ],
        // 0.07 / 0.00001 is 7000.000000000001 in floating point.
        ["cap 0.07", {
            query: "q",
            sources: { data: { max_variable_cost_usd: 0.07 } },
        }, 77_000],
    ];
    for (const [label, body, held] of cases) {
        const usage = await estimateEndpoint(unit, { body });
        assertEquals(micros(usage.credits.default), held, label);
    }
});

Deno.test("tako#v3/search rejects the fields and the empty sources Tako refuses or the connector doesn't expose", async () => {
    const unit = await testSealedUnit(ID);
    const bodies: Json[] = [
        { query: "q", variable_cost: false },
        { query: "q", zdr: true },
        { query: "q", sources: {} },
        // null only where Tako's OpenAPI allows it
        { query: "q", effort: null },
        { query: "q", sources: { data: null } },
        { query: "q", sources: { tako: {} } },
        { query: "q", sources: { data: { variable_cost: false } } },
        { query: "q", sources: { data: { mode: "inline" } } },
        { query: "q", output_settings: { force_refresh: true } },
    ];
    for (const body of bodies) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // the nearest accepted neighbours of the empty sources
    const neighbours: Json[] = [{ web: {} }, { data: {} }];
    for (const sources of neighbours) {
        await run("recorded-search-empty.json", { query: "q", sources });
    }
});

async function sentBody(body: Json): Promise<unknown> {
    let sent: unknown;
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            request_id: "r",
                            usage: { total_cost_usd: 0.007 },
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    }).load(await testSealedUnit(ID));
    await loaded.run({ body });
    return sent;
}

Deno.test("tako#v3/search sends the binding defaults to Tako", async () => {
    assertEquals(await sentBody({ query: "stripe.com monthly visits" }), {
        query: "stripe.com monthly visits",
        effort: "fast",
        sources: {
            data: {
                include_contents: false,
                max_rows: 20,
                max_variable_cost_usd: 0.25,
            },
            web: { highlights: true },
        },
    });
});

Deno.test("tako#v3/search keeps a caller's sources as sent, defaults filled in", async () => {
    assertEquals(
        await sentBody({
            query: "stripe.com monthly visits",
            sources: { data: { include_contents: true, node_ids: ["co_1"] } },
        }),
        {
            query: "stripe.com monthly visits",
            effort: "fast",
            sources: {
                data: {
                    include_contents: true,
                    max_rows: 20,
                    max_variable_cost_usd: 0.25,
                    node_ids: ["co_1"],
                },
            },
        },
    );
});

Deno.test("tako#v3/search sends count only as the caller sets it, so flat_results.max_results can size retrieval; max_rows still defaults to 20", async () => {
    const flat = {
        query: "q",
        effort: "deep",
        output_settings: { flat_results: { max_results: 20 } },
    };
    const cases: Array<[Json, unknown, unknown]> = [
        // [sources.data sent by the caller, count sent, max_rows sent]
        [{ include_contents: true }, undefined, 20],
        [
            { include_contents: true, count: null, max_rows: null },
            undefined,
            20,
        ],
        [{ include_contents: true, count: 7, max_rows: 50 }, 7, 50],
    ];
    for (const [data, count, maxRows] of cases) {
        const wire = await sentBody({ ...flat, sources: { data } }) as {
            sources: { data: Record<string, unknown> };
            output_settings: unknown;
        };
        const label = JSON.stringify(data);
        assertEquals("count" in wire.sources.data, count !== undefined, label);
        assertEquals(wire.sources.data.count, count, label);
        assertEquals(wire.sources.data.max_rows, maxRows, label);
        assertEquals(wire.output_settings, flat.output_settings, label);
    }
});

Deno.test("tako#v3/search compiled schema carries the binding defaults", async () => {
    const unit = await testSealedUnit(ID);
    const body = unit.doc.input.schema.body as {
        properties: Record<string, Record<string, unknown>>;
    };
    const sources = body.properties.sources as {
        default: unknown;
        description?: string;
        minProperties?: number;
        properties: Record<
            string,
            {
                description?: string;
                properties: Record<string, { default?: unknown }>;
            }
        >;
    };

    assertEquals(body.properties.effort.default, "fast");
    assertEquals(sources.default, { data: {}, web: {} });
    assertEquals(sources.minProperties, 1);
    assertEquals(sources.description, SOURCES_DESCRIPTION);
    assertEquals(sources.properties.data.description, DATA_SOURCE_DESCRIPTION);
    assertEquals(sources.properties.web.description, WEB_SOURCE_DESCRIPTION);
    assertEquals("default" in sources.properties.data.properties.count, false);
    assertEquals(
        sources.properties.data.properties.max_variable_cost_usd.default,
        0.25,
    );
    assertEquals(sources.properties.data.properties.max_rows.default, 20);
    assertEquals(sources.properties.web.properties.highlights.default, true);
});

Deno.test({
    name: "tako#v3/search live (gated on TAKO_API_KEY)",
    ignore: liveSkip("tako"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const input = {
            body: {
                query: "US unemployment rate",
                sources: { data: { include_contents: true, max_rows: 5 } },
            },
        };
        const hold = await estimateEndpoint(unit, input);
        const result = await runEndpoint({ unit, input, mode: "live" });

        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const settled = result.usage.credits.default;
        assert(
            typeof settled === "number" && settled <= hold.credits.default,
            `settled ${settled} above the hold ${hold.credits.default}`,
        );
        assert(!("usage" in (result.output as Record<string, unknown>)));
    },
});

Deno.test({
    name:
        "tako#v3/search live card prices fit the rates the hold assumes (gated on TAKO_API_KEY)",
    ignore: liveSkip("tako"),
    fn: async () => {
        const heldRowCpmUsd = 1.6;
        const heldCardBaselineUsd = 0.001;
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    query: "Stripe headcount and website traffic",
                    sources: { data: { count: 20 } },
                },
            },
            mode: "live",
        });

        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const cards = (result.output as { cards?: Json[] }).cards ?? [];
        const prices = cards.flatMap((card) => {
            const pricing = (card as {
                content?: {
                    export_pricing?: {
                        baseline_usd: number;
                        row_cpm_usd: number;
                    };
                };
            }).content?.export_pricing;
            return pricing === undefined ? [] : [pricing];
        });
        assert(prices.length > 0, "no card carried export_pricing");
        for (const price of prices) {
            assert(
                price.row_cpm_usd <= heldRowCpmUsd,
                `row rate ${price.row_cpm_usd} per 1,000 above the held ${heldRowCpmUsd}`,
            );
            assert(
                price.baseline_usd <= heldCardBaselineUsd,
                `card baseline ${price.baseline_usd} above the held ${heldCardBaselineUsd}`,
            );
        }
    },
});
