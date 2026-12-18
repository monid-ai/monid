import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The channel3 provider suite. It holds what is true across the fifteen
 * docs (the rate table, the fn provenance, the copy rules) and the nine
 * brand, category and website reads, which share one shape (FREE, the
 * provider's output hook, a GET) and are tested here rather than in nine
 * near-identical endpoint files (the litescrape D6 layout). The six
 * endpoints that return buy links carry their own `endpoint.test.ts`.
 *
 * Channel3 reports no usage meter, so there is no `consolidate`: the derived
 * fold is the bill, and the rate table below is the only thing standing
 * between a typo and a wrong bill.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const RATE_KEYS = ["max_commission_rate", "best_commission_rate"];

/**
 * Channel3's draw per endpoint (https://channel3.ai/docs/pricing, read
 * 2026-11-26): one credit for search, image search, lookup, browse and
 * similar; nothing for products, brands, categories and websites. Literals
 * on purpose: deriving them from each doc's model would make the test a
 * tautology. A new endpoint must state its row here.
 */
const RATE: Record<string, { kind: string; amount?: number }> = {
    "channel3#v1/search": { kind: "PER_UNIT", amount: 1 },
    "channel3#v1/image-search": { kind: "PER_UNIT", amount: 1 },
    "channel3#v1/browse": { kind: "PER_UNIT", amount: 1 },
    "channel3#v1/similar": { kind: "PER_UNIT", amount: 1 },
    "channel3#v1/lookup": { kind: "PER_CALL", amount: 1 },
    "channel3#v1/products/{product_id}": { kind: "FREE" },
    "channel3#v1/brands/search": { kind: "FREE" },
    "channel3#v1/brands": { kind: "FREE" },
    "channel3#v1/brands/{brand_id}": { kind: "FREE" },
    "channel3#v1/categories/search": { kind: "FREE" },
    "channel3#v1/categories": { kind: "FREE" },
    "channel3#v1/categories/{slug}": { kind: "FREE" },
    "channel3#v1/websites/search": { kind: "FREE" },
    "channel3#v1/websites": { kind: "FREE" },
    "channel3#v1/websites/{website_id}": { kind: "FREE" },
};

const PRODUCT_PAGES = [
    "channel3#v1/browse",
    "channel3#v1/image-search",
    "channel3#v1/search",
    "channel3#v1/similar",
];
const LINK_ENDPOINTS = [
    ...PRODUCT_PAGES,
    "channel3#v1/lookup",
    "channel3#v1/products/{product_id}",
].sort();

/** The nine vocabulary reads: a happy input and the fixture it replays. */
const VOCABULARY: Record<string, { input: RunInput; fixture: string }> = {
    "channel3#v1/brands/search": {
        input: { queryParams: { query: "Example", limit: 2 } },
        fixture: "synthetic-brands-search",
    },
    "channel3#v1/brands": {
        input: {
            queryParams: {
                limit: 2,
                category_ids: ["sneakers", "running-shoes"],
            },
        },
        fixture: "synthetic-brands-list",
    },
    "channel3#v1/brands/{brand_id}": {
        input: { pathParams: { brand_id: "brd-synthetic-1" } },
        fixture: "synthetic-brand",
    },
    "channel3#v1/categories/search": {
        input: { queryParams: { query: "sneakers" } },
        fixture: "synthetic-categories-search",
    },
    "channel3#v1/categories": {
        input: { queryParams: { roots_only: true, page: 2, page_size: 50 } },
        fixture: "synthetic-categories-list",
    },
    "channel3#v1/categories/{slug}": {
        input: { pathParams: { slug: "sneakers" } },
        fixture: "category",
    },
    "channel3#v1/websites/search": {
        input: {
            queryParams: { query: "example", category_ids: ["sneakers"] },
        },
        fixture: "synthetic-websites-search",
    },
    "channel3#v1/websites": {
        input: { queryParams: { cursor: "cursor-synthetic-2" } },
        fixture: "synthetic-websites-list",
    },
    "channel3#v1/websites/{website_id}": {
        input: { pathParams: { website_id: "nike.com" } },
        fixture: "website",
    },
};

const channel3Ids = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("channel3#"))
        .sort();

/** The fixture body with the two rate keys removed at any depth: what the
 *  caller must receive from a vocabulary read. */
const withoutRates = (value: Json): Json => {
    if (Array.isArray(value)) return value.map(withoutRates);
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(
        Object.entries(value)
            .filter(([key]) => !RATE_KEYS.includes(key))
            .map(([key, inner]) => [key, withoutRates(inner)]),
    );
};

/** Whether a compiled JSON Schema carries a `default` KEYWORD anywhere (an
 *  enum VALUE "default", such as search's mode, is not one). */
const hasDefaultKeyword = (node: Json): boolean => {
    if (Array.isArray(node)) return node.some(hasDefaultKeyword);
    if (node === null || typeof node !== "object") return false;
    return Object.entries(node).some(([key, inner]) =>
        key === "default" || (key !== "enum" && hasDefaultKeyword(inner))
    );
};

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        `${id} ${JSON.stringify(input)}`,
    );

// ---------------------------------------------------------------------------
// the catalog
// ---------------------------------------------------------------------------

Deno.test("channel3 docs: the fifteen ids are exactly the rate table", async () => {
    assertEquals(await channel3Ids(), Object.keys(RATE).sort());
});

Deno.test("channel3 docs: one host, one header, v1's budget, no meter and no wire hook", async () => {
    const bundle = await testBundle();
    for (const id of await channel3Ids()) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.request.url,
            `https://api.trychannel3.com/${id.split("#")[1]}`,
            id,
        );
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["x-api-key"], id);
        assertEquals(doc.timeouts, { requestMs: 60_000, runMs: 75_000 }, id);
        assertEquals(doc.request.headers, undefined, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromError, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.meta.categories, undefined, id);
        assertEquals(doc.usage.model.kind, RATE[id].kind, id);
        if (RATE[id].amount !== undefined) {
            assertEquals(
                (doc.usage.model as { consumes: Json }).consumes,
                { credit: "default", amount: RATE[id].amount },
                id,
            );
            assertEquals(doc.usage.credits, {
                default: { label: "Channel3 credits" },
            }, id);
        }
    }
    // every key travels in the same header
    const injectKeys = new Set(
        (await channel3Ids()).map((id) =>
            bundle.endpoints[id].auth.inject.$fn.key
        ),
    );
    assertEquals(injectKeys.size, 1);
});

Deno.test("channel3 fns: the product pages own one estimate and one 0|1 evidence; free and flat docs are synthesized", async () => {
    const bundle = await testBundle();
    const [first] = PRODUCT_PAGES;
    for (const id of PRODUCT_PAGES) {
        const usage = bundle.endpoints[id].usage;
        assertEquals(
            usage.estimate.$fn.key,
            bundle.endpoints[first].usage.estimate.$fn.key,
            id,
        );
        assertEquals(
            usage.evidence.$fn.key,
            bundle.endpoints[first].usage.evidence.$fn.key,
            id,
        );
        assert(
            bundle.fnTable[usage.evidence.$fn.key].provenance.startsWith(
                "connectors/channel3/endpoints/",
            ),
            `${id}: the evidence is authored on the endpoint`,
        );
    }
    for (const id of await channel3Ids()) {
        if (PRODUCT_PAGES.includes(id)) continue;
        for (const fn of ["estimate", "evidence"] as const) {
            assertEquals(
                bundle.fnTable[bundle.endpoints[id].usage[fn].$fn.key]
                    .provenance,
                "core#usage.synthesizedEmpty",
                `${id} ${fn}`,
            );
        }
    }
});

Deno.test("channel3 fns: one output hook serves the six link endpoints, the provider's serves the nine others", async () => {
    const bundle = await testBundle();
    const keyOf = (id: string) => {
        const ref = bundle.endpoints[id].output.fromResponse;
        assert(ref, `${id}: an output hook must run`);
        return ref.$fn.key;
    };
    const link = keyOf(LINK_ENDPOINTS[0]);
    const vocabulary = keyOf("channel3#v1/brands");
    assert(link !== vocabulary);
    for (const id of await channel3Ids()) {
        assertEquals(
            keyOf(id),
            LINK_ENDPOINTS.includes(id) ? link : vocabulary,
            id,
        );
    }
    assertEquals(
        bundle.fnTable[vocabulary].provenance,
        "connectors/channel3/provider.ts#output.fromResponse",
    );
});

Deno.test("channel3 meta: live documentation, no commission wording, the shared notes where they belong", async () => {
    const bundle = await testBundle();
    const provider = bundle.providers["channel3"];
    const copy = (meta: Record<string, unknown>) =>
        [meta.summary, meta.description, ...(meta.notes as string[] ?? [])]
            .join(" ").toLowerCase();
    for (const word of ["commission", "affiliate"]) {
        assertEquals(copy(provider.meta).includes(word), false, word);
    }
    for (const id of await channel3Ids()) {
        const meta = bundle.endpoints[id].meta;
        assert(
            meta.docsUrl?.startsWith(
                "https://channel3.ai/docs/api-reference/v1/",
            ),
            id,
        );
        for (const word of ["commission", "affiliate", "trychannel3"]) {
            assertEquals(copy(meta).includes(word), false, `${id}: ${word}`);
        }
        const notes = (meta.notes ?? []).join(" ");
        assert(notes.includes("Wait 5 seconds, then retry"), id);
        // the snapshot, retail-price and disclosure notes ride the link
        // endpoints only
        assertEquals(
            notes.includes("A run's output is a snapshot"),
            LINK_ENDPOINTS.includes(id),
            id,
        );
        assertEquals(
            notes.includes("top-level `disclosure`"),
            LINK_ENDPOINTS.includes(id),
            id,
        );
    }
    // each paged doc names its own continuation field
    const notesOf = (id: string) =>
        (bundle.endpoints[id].meta.notes ?? []).join(" ");
    for (const id of PRODUCT_PAGES) {
        assert(notesOf(id).includes("`next_page_token`"), id);
    }
    for (const id of ["channel3#v1/brands", "channel3#v1/websites"]) {
        assert(notesOf(id).includes("`next_cursor`"), id);
    }
    assert(notesOf("channel3#v1/categories").includes("`page_size`"));
    // the search doc says where filter values come from
    for (
        const source of [
            "channel3#v1/brands/search",
            "channel3#v1/categories/search",
            "channel3#v1/websites/search",
        ]
    ) {
        assert(notesOf("channel3#v1/search").includes(source), source);
    }
});

Deno.test("channel3 schemas: the commission-scoping country is refused, and nothing is defaulted", async () => {
    const bundle = await testBundle();
    for (const id of await channel3Ids()) {
        const schema = bundle.endpoints[id].input.schema as Json;
        assertEquals(hasDefaultKeyword(schema), false, id);
        const text = JSON.stringify(schema);
        assertEquals(text.includes("collection_id"), false, id);
        assertEquals(text.includes("offer_refresh_timeout_ms"), false, id);
        assertEquals(text.includes("base64_image"), false, id);
    }
    for (
        const [id, input] of [
            ["channel3#v1/brands/search", { query: "Nike" }],
            ["channel3#v1/brands", {}],
            ["channel3#v1/websites/search", { query: "nike.com" }],
            ["channel3#v1/websites", {}],
        ] as const
    ) {
        await rejects(id, { queryParams: { ...input, country: "US" } });
    }
    await rejects("channel3#v1/brands/{brand_id}", {
        pathParams: { brand_id: "brd-synthetic-1" },
        queryParams: { country: "US" },
    });
    await rejects("channel3#v1/websites/{website_id}", {
        pathParams: { website_id: "nike.com" },
        queryParams: { country: "US" },
    });
});

Deno.test("channel3 schemas: every endpoint without query parameters declares an empty strict query", async () => {
    // the engine validates only the locations a doc declares and forwards
    // the rest, so an undeclared query would reach the vendor unvalidated
    const bundle = await testBundle();
    const noQuery = [
        ...PRODUCT_PAGES,
        "channel3#v1/lookup",
        "channel3#v1/brands/{brand_id}",
        "channel3#v1/categories/{slug}",
        "channel3#v1/websites/{website_id}",
    ];
    for (const id of noQuery) {
        const { $schema: _, ...query } = bundle.endpoints[id].input.schema
            .queryParams as Record<string, Json>;
        assertEquals(query, {
            type: "object",
            properties: {},
            additionalProperties: false,
        }, id);
    }
});

// ---------------------------------------------------------------------------
// the nine vocabulary reads
// ---------------------------------------------------------------------------

Deno.test("channel3 vocabulary: every read is free, strips the rates, adds no disclosure", async () => {
    const vocabularyIds = (await channel3Ids()).filter((id) =>
        !LINK_ENDPOINTS.includes(id)
    );
    assertEquals(Object.keys(VOCABULARY).sort(), vocabularyIds);
    for (const [id, { input, fixture }] of Object.entries(VOCABULARY)) {
        const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
        // replay matches the exact wire URL: a passing run proves the
        // repeated `category_ids`, the typed scalars and the domain path
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture: loaded,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(result.output, withoutRates(loaded.calls[0].res.body), id);
        const text = JSON.stringify(result.output);
        assertEquals(text.includes("_commission_rate"), false, id);
        assertEquals(text.includes("disclosure"), false, id);
        assertEquals(
            await estimateEndpoint(await testSealedUnit(id), input),
            { credits: {}, evidence: {} },
            id,
        );
    }
    // the fixtures did carry the keys the strip removes
    const brands = await loadFixture(`${FIXTURES}synthetic-brands-search.json`);
    assert(JSON.stringify(brands).includes("best_commission_rate"));
});

Deno.test("channel3 vocabulary: the wire spellings the fixtures pin", async () => {
    const url = async (fixture: string) =>
        new URL(
            (await loadFixture(`${FIXTURES}${fixture}.json`)).calls[0].req.url,
        );
    const brands = await url("synthetic-brands-list");
    assertEquals(brands.searchParams.getAll("category_ids"), [
        "sneakers",
        "running-shoes",
    ]);
    const categories = await url("synthetic-categories-list");
    assertEquals(categories.searchParams.get("roots_only"), "true");
    assertEquals(categories.searchParams.get("page"), "2");
    assertEquals(categories.searchParams.get("page_size"), "50");
    assertEquals(
        (await url("website")).href,
        "https://api.trychannel3.com/v1/websites/nike.com",
    );
});

Deno.test("channel3 vocabulary: provider errors are zero-billed data", async () => {
    for (
        const [id, input, fixture, status] of [
            ["channel3#v1/brands", {}, "forbidden-get", 403],
            ["channel3#v1/categories", {}, "forbidden-get", 403],
            ["channel3#v1/websites", {}, "forbidden-get", 403],
            [
                "channel3#v1/brands/{brand_id}",
                { pathParams: { brand_id: "brd-missing" } },
                "synthetic-brand-not-found",
                404,
            ],
            [
                "channel3#v1/categories/{slug}",
                { pathParams: { slug: "not-a-category" } },
                "synthetic-category-not-found",
                404,
            ],
            [
                "channel3#v1/websites/{website_id}",
                { pathParams: { website_id: "unknown.example" } },
                "synthetic-website-not-found",
                404,
            ],
        ] as const
    ) {
        const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture: loaded,
        });
        assertEquals(result.httpStatus, status, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(result.output, loaded.calls[0].res.body, id);
    }
});

Deno.test("channel3 vocabulary: schema gates with passing near twins", async () => {
    const search = "channel3#v1/brands/search";
    await rejects(search, { queryParams: {} });
    await rejects(search, { queryParams: { query: "" } });
    await rejects(search, { queryParams: { query: "x".repeat(201) } });
    await rejects(search, { queryParams: { query: "Nike", limit: 21 } });
    assertEquals(
        await estimateEndpoint(await testSealedUnit(search), {
            queryParams: { query: "x".repeat(200), limit: 20 },
        }),
        { credits: {}, evidence: {} },
    );
    await rejects("channel3#v1/categories/search", {
        queryParams: { query: "sofas", category_ids: ["x"] },
    });
    await rejects("channel3#v1/brands", { queryParams: { limit: 101 } });
    await rejects("channel3#v1/websites", { queryParams: { cursor: "" } });
    await rejects("channel3#v1/categories", { queryParams: { page: 0 } });
    await rejects("channel3#v1/categories", {
        queryParams: { page_size: 101 },
    });
    for (
        const [id, param] of [
            ["channel3#v1/brands/{brand_id}", "brand_id"],
            ["channel3#v1/categories/{slug}", "slug"],
            ["channel3#v1/websites/{website_id}", "website_id"],
        ] as const
    ) {
        for (const bad of [".", "..", "a b", ""]) {
            await rejects(id, { pathParams: { [param]: bad } });
        }
        await rejects(id, {
            pathParams: { [param]: "ok" },
            queryParams: { debug: "1" },
        });
    }
});

type LiveShape = [key: string, type: "array" | "string"];

/** Live shape, not amounts: the output is an object whose `key` holds the
 *  JSON type the fixtures pin. A 200 with `{}` fails here. */
const assertLiveShape = (
    id: string,
    output: Json,
    [key, type]: LiveShape,
) => {
    assert(
        output !== null && typeof output === "object" &&
            !Array.isArray(output),
        `${id}: expected an object, got ${JSON.stringify(output)}`,
    );
    const value = (output as Record<string, Json>)[key];
    assert(
        type === "array" ? Array.isArray(value) : typeof value === "string",
        `${id}: expected ${key} as ${type}, got ${JSON.stringify(output)}`,
    );
};

Deno.test({
    name: "channel3 vocabulary live (gated on CHANNEL3_CREDENTIALS_API_KEY)",
    ignore: liveSkip("channel3"),
    fn: async () => {
        // free reads: one live call each, shape only
        const live: Record<string, { input: RunInput; shape: LiveShape }> = {
            "channel3#v1/brands/search": {
                input: { queryParams: { query: "Nike", limit: 1 } },
                shape: ["brands", "array"],
            },
            "channel3#v1/brands": {
                input: { queryParams: { limit: 1 } },
                shape: ["items", "array"],
            },
            "channel3#v1/categories/search": {
                input: { queryParams: { query: "sneakers", limit: 1 } },
                shape: ["categories", "array"],
            },
            "channel3#v1/categories": {
                input: { queryParams: { roots_only: true, page_size: 1 } },
                shape: ["items", "array"],
            },
            "channel3#v1/categories/{slug}": {
                input: { pathParams: { slug: "sneakers" } },
                shape: ["slug", "string"],
            },
            "channel3#v1/websites/search": {
                input: { queryParams: { query: "nike.com", limit: 1 } },
                shape: ["websites", "array"],
            },
            "channel3#v1/websites": {
                input: { queryParams: { limit: 1 } },
                shape: ["items", "array"],
            },
            "channel3#v1/websites/{website_id}": {
                input: { pathParams: { website_id: "nike.com" } },
                shape: ["id", "string"],
            },
        };
        for (const [id, { input, shape }] of Object.entries(live)) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            // the vendor enables the websites list per account; one without
            // it answers with an error, which is data, not a connector fault
            const restricted = id === "channel3#v1/websites" &&
                result.isProviderError &&
                JSON.stringify(result.output).includes("restricted");
            if (restricted) {
                console.warn(`${id}: not enabled for this account, skipped`);
                assertEquals(result.usage, { credits: {}, evidence: {} }, id);
                continue;
            }
            assertEquals(
                result.isProviderError,
                false,
                `${id}: ${JSON.stringify(result.output)}`,
            );
            assertEquals(result.usage, { credits: {}, evidence: {} }, id);
            assertLiveShape(id, result.output, shape);
            const text = JSON.stringify(result.output);
            assertEquals(text.includes("_commission_rate"), false, id);
            assertEquals(text.includes("disclosure"), false, id);
        }
        // the brand detail takes an id from the live brand search
        const brands = await runEndpoint({
            unit: await testSealedUnit("channel3#v1/brands/search"),
            input: { queryParams: { query: "Nike", limit: 1 } },
            mode: "live",
        });
        const [brand] = (brands.output as Record<string, Json>)
            .brands as Record<string, Json>[];
        const detailId = "channel3#v1/brands/{brand_id}";
        const detail = await runEndpoint({
            unit: await testSealedUnit(detailId),
            input: { pathParams: { brand_id: String(brand.id) } },
            mode: "live",
        });
        assertEquals(
            detail.isProviderError,
            false,
            JSON.stringify(detail.output),
        );
        assertEquals(detail.usage, { credits: {}, evidence: {} }, detailId);
        assertLiveShape(detailId, detail.output, ["id", "string"]);
        const detailText = JSON.stringify(detail.output);
        assertEquals(detailText.includes("_commission_rate"), false, detailId);
        assertEquals(detailText.includes("disclosure"), false, detailId);
    },
});
