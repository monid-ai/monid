import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, RunKind } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ANSWER = fromFileUrl(
    new URL("./fixtures/synthetic-answer.json", import.meta.url),
);
const UNAUTHORIZED = fromFileUrl(
    new URL("./fixtures/synthetic-unauthorized.json", import.meta.url),
);
const METER = "x-credits-charged";

async function run(
    id: string,
    body: Record<string, Json>,
    headers: Record<string, string> = {},
    result?: Json,
) {
    const unit = await testSealedUnit(id);
    const fixture = await loadFixture(ANSWER);
    fixture.calls[0].res.headers = headers;
    if (result !== undefined) {
        fixture.calls[0].res.body = { success: true, result };
    }
    return runEndpoint({ unit, input: { body }, mode: "replay", fixture });
}

const CHATGPT = "cloro#monitor/chatgpt";
const GEMINI = "cloro#monitor/gemini";
const AIMODE = "cloro#monitor/aimode";
const GOOGLE = "cloro#monitor/google";
const GOOGLE_NEWS = "cloro#monitor/google/news";
const BING_AIMODE = "cloro#monitor/bing/aimode";
const BING = "cloro#monitor/bing";
const META_AI = "cloro#monitor/meta-ai";
const GOOGLE_PRODUCT = "cloro#monitor/google/product";
const CHATGPT_BODY = {
    prompt: "What is Example Corp?",
    country: "US",
    include: { shopping: true, ads: true },
    state: "CA",
};

Deno.test("cloro billing: the X-Credits-Charged claim settles the bill", async () => {
    const result = await run(CHATGPT, CHATGPT_BODY, { [METER]: "7" });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 5 base + 2 state; ads are free and no shopping product loaded
    assertEquals(result.usage, {
        credits: { default: 7 },
        evidence: { call: 1, state_targeting: 1 },
    });
});

Deno.test("cloro billing: a fractional claim for shopping products settles the bill", async () => {
    // 3 products whose offers loaded, 0.5 credits each
    const result = await run(CHATGPT, CHATGPT_BODY, { [METER]: "8.5" });
    assertEquals(result.usage, {
        credits: { default: 8.5 },
        evidence: { call: 1, state_targeting: 1 },
        mismatch: { derived: { default: 7 } },
    });
});

Deno.test("cloro billing: a claim that differs from the card wins, the card rides as mismatch", async () => {
    // a per-organization credit override on cloro's side
    const result = await run(CHATGPT, CHATGPT_BODY, { [METER]: "8" });
    assertEquals(result.usage, {
        credits: { default: 8 },
        evidence: { call: 1, state_targeting: 1 },
        mismatch: { derived: { default: 7 } },
    });
});

Deno.test("cloro billing: missing or malformed meters fall back to the card", async () => {
    for (
        const headers of <Record<string, string>[]> [
            {},
            { [METER]: "" },
            { [METER]: "-1" },
            { [METER]: "1e2" },
            { [METER]: ".5" },
            { [METER]: "1.5.0" },
            { [METER]: "NaN" },
            { [METER]: "9007199254740992" },
        ]
    ) {
        const result = await run(CHATGPT, CHATGPT_BODY, headers);
        assertEquals(result.usage, {
            credits: { default: 7 },
            evidence: { call: 1, state_targeting: 1 },
        }, JSON.stringify(headers));
    }
});

Deno.test("cloro billing: provider errors settle zero and are digested", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(UNAUTHORIZED);
    fixture.calls[0].res.headers = { [METER]: "7" };
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "anything", country: "US" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid or expired API key",
        code: "INVALID_OR_EXPIRED_API_KEY",
        raw: fixture.calls[0].res.body,
    });
});

// The card, per endpoint, with no meter header. Rate card:
// https://cloro.com/docs/guides/providers (checked 2026-12-18).
const cards: {
    id: string;
    body: Record<string, Json>;
    credits: number;
    evidence: Record<string, number>;
}[] = [
    {
        id: CHATGPT,
        body: { prompt: "p", country: "US" },
        credits: 5,
        evidence: { call: 1 },
    },
    {
        id: CHATGPT,
        body: { prompt: "p", country: "US", include: { markdown: true } },
        credits: 5,
        evidence: { call: 1 },
    },
    {
        id: "cloro#monitor/gemini",
        body: { prompt: "p", country: "US", state: "NY" },
        credits: 6,
        evidence: { call: 1, state_targeting: 1 },
    },
    {
        id: "cloro#monitor/google",
        body: { query: "q", country: "US" },
        credits: 3,
        evidence: { call: 1 },
    },
    {
        id: "cloro#monitor/google",
        body: {
            query: "q",
            country: "US",
            pages: 3,
            include: { aioverview: {} },
        },
        credits: 9,
        evidence: { call: 1, extra_page: 2, ai_overview: 1 },
    },
    {
        // url shape: num=30 is three pages; paaAioverview is the add-on
        id: "cloro#monitor/google",
        body: {
            url: "https://www.google.com/search?q=laptops&num=30",
            include: { paaAioverview: true },
        },
        credits: 9,
        evidence: { call: 1, extra_page: 2, ai_overview: 1 },
    },
    {
        // num is read from the query string, never from the fragment
        id: "cloro#monitor/google",
        body: { url: "https://www.google.com/search?q=laptops#x&num=100" },
        credits: 3,
        evidence: { call: 1 },
    },
    {
        // num above 100 caps at 10 pages (only a phone with infiniteScroll
        // goes past result 30)
        id: "cloro#monitor/google",
        body: {
            url: "https://www.google.com/search?q=laptops&num=250",
            device: "mobile",
            infiniteScroll: true,
        },
        credits: 21,
        evidence: { call: 1, extra_page: 9 },
    },
    {
        // infiniteScroll costs the same as the same number of pages
        id: "cloro#monitor/google",
        body: {
            query: "q",
            country: "US",
            device: "ios",
            pages: 10,
            infiniteScroll: true,
        },
        credits: 21,
        evidence: { call: 1, extra_page: 9 },
    },
    {
        id: "cloro#monitor/google/news",
        body: { query: "q", country: "US" },
        credits: 3,
        evidence: { call: 1 },
    },
    {
        id: "cloro#monitor/google/news",
        body: { query: "q", gl: "us", pages: 2 },
        credits: 5,
        evidence: { call: 1, extra_page: 1 },
    },
    {
        // one price, so the model is a leaf and the line is its unit
        id: AIMODE,
        body: { prompt: "p", country: "US" },
        credits: 4,
        evidence: { RESULT: 1 },
    },
    {
        id: BING_AIMODE,
        body: { prompt: "p", country: "DE", include: { markdown: true } },
        credits: 4,
        evidence: { call: 1 },
    },
    {
        id: BING_AIMODE,
        body: { prompt: "p", country: "US", state: "NY" },
        credits: 6,
        evidence: { call: 1, state_targeting: 1 },
    },
    {
        id: META_AI,
        body: { prompt: "p", country: "DE", include: { markdown: true } },
        credits: 4,
        evidence: { call: 1 },
    },
    {
        id: META_AI,
        body: { prompt: "p", country: "US", state: "NY" },
        credits: 6,
        evidence: { call: 1, state_targeting: 1 },
    },
    {
        id: BING,
        body: { query: "q", country: "US", include: { html: true } },
        credits: 3,
        evidence: { call: 1 },
    },
    {
        // false does not turn on the add-on
        id: BING,
        body: { query: "q", country: "US", include: { aioverview: false } },
        credits: 3,
        evidence: { call: 1 },
    },
    {
        id: BING,
        body: { query: "q", country: "DE", include: { aioverview: true } },
        credits: 5,
        evidence: { call: 1, ai_overview: 1 },
    },
    {
        id: BING,
        body: {
            query: "q",
            country: "US",
            include: { aioverview: { markdown: true } },
        },
        credits: 5,
        evidence: { call: 1, ai_overview: 1 },
    },
    {
        // first does not change the card
        id: BING,
        body: {
            query: "q",
            country: "US",
            pages: 3,
            first: 11,
            include: { aioverview: true },
        },
        credits: 9,
        evidence: { call: 1, extra_page: 2, ai_overview: 1 },
    },
    {
        id: GOOGLE_PRODUCT,
        body: { productResultToken: "t" },
        credits: 1,
        evidence: { RESULT: 1 },
    },
];

for (const card of cards) {
    Deno.test(`cloro card: ${card.id} ${JSON.stringify(card.body)}`, async () => {
        const result = await run(card.id, card.body);
        assertEquals(result.usage, {
            credits: { default: card.credits },
            evidence: card.evidence,
        });
    });
}

// AN EMPTY ANSWER IS FREE. cloro charges every one of these; the caller pays
// only for a result that holds something.
const ASSISTANTS = [CHATGPT, GEMINI, AIMODE, BING_AIMODE, META_AI];
const RESULTS_PAGES = [GOOGLE, BING];
const SOURCE = { url: "https://example.com/about", label: "Example Corp" };
const REFUSAL = "I can't help with that.";
const answers: { name: string; result: Json; billed: boolean }[] = [
    {
        name: "a refusal",
        result: { text: REFUSAL, sources: [], citationPills: [] },
        billed: false,
    },
    {
        name: "a refusal with empty cards",
        result: { text: REFUSAL, sources: [], shoppingCards: [], map: [] },
        billed: false,
    },
    { name: "no text at all", result: { sources: [] }, billed: false },
    { name: "a null text", result: { text: null }, billed: false },
    {
        name: "159 characters",
        result: { text: "a".repeat(159), sources: [] },
        billed: false,
    },
    {
        name: "160 characters",
        result: { text: "a".repeat(160), sources: [] },
        billed: true,
    },
    {
        name: "a short text with a source",
        result: { text: "Yes.", sources: [SOURCE] },
        billed: true,
    },
    {
        name: "a short text with searched pages",
        result: { text: "Yes.", sources: [], searchedPages: [SOURCE] },
        billed: true,
    },
    {
        name: "a blank text with searched pages",
        result: { text: "  ", sources: [], searchedPages: [SOURCE] },
        billed: false,
    },
    ...[
        "shoppingCards",
        "inlineProducts",
        "images",
        "videos",
        "map",
        "places",
        "ads",
    ].map((card) => ({
        name: `a short text with ${card}`,
        result: { text: "Yes.", sources: [], [card]: [{ position: 1 }] },
        billed: true,
    })),
    {
        name: "AI Mode's nested ads",
        result: { text: "Yes.", ads: { title: "Ads", ads: [SOURCE] } },
        billed: true,
    },
    {
        name: "AI Mode's nested ads, empty",
        result: { text: "Yes.", ads: { title: "Ads", ads: [] } },
        billed: false,
    },
];

for (const answer of answers) {
    Deno.test(`cloro empty answer: ${answer.name} is ${answer.billed ? "billed" : "free"}`, async () => {
        for (const id of ASSISTANTS) {
            const body = { prompt: "p", country: "US" };
            // the receipt settles an answer; the card does without one
            const receipt = await run(
                id,
                body,
                { [METER]: "9" },
                answer.result,
            );
            assertEquals(
                receipt.usage.credits,
                answer.billed ? { default: 9 } : {},
                id,
            );
            assertEquals("mismatch" in receipt.usage, answer.billed, id);
            const card = await run(id, body, {}, answer.result);
            assertEquals(
                card.usage.credits,
                answer.billed ? { default: id === CHATGPT ? 5 : 4 } : {},
                id,
            );
        }
    });
}

Deno.test("cloro empty answer: the add-ons are free too", async () => {
    const refused = { text: REFUSAL, sources: [] };
    for (
        const [id, body, result] of <[string, Record<string, Json>, Json][]> [
            [CHATGPT, CHATGPT_BODY, refused],
            [GEMINI, { prompt: "p", country: "US", state: "NY" }, refused],
            [GOOGLE, {
                query: "q",
                country: "US",
                pages: 3,
                include: { aioverview: {} },
            }, { organicResults: [] }],
            [BING, {
                query: "q",
                country: "US",
                pages: 3,
                include: { aioverview: true },
            }, { organicResults: [] }],
            [META_AI, { prompt: "p", country: "US", state: "NY" }, refused],
            [GOOGLE_NEWS, { query: "q", country: "US", pages: 3 }, {
                newsResults: [],
            }],
        ]
    ) {
        for (
            const headers of <Record<string, string>[]> [{}, { [METER]: "11" }]
        ) {
            const { usage } = await run(id, body, headers, result);
            assertEquals(usage, { credits: {}, evidence: { call: 0 } }, id);
        }
    }
});

Deno.test("cloro empty answer: a body without a result is free", async () => {
    for (const id of [...ASSISTANTS, ...RESULTS_PAGES, GOOGLE_NEWS]) {
        const body: Record<string, Json> = ASSISTANTS.includes(id)
            ? { prompt: "p", country: "US" }
            : { query: "q", country: "US" };
        const { usage } = await run(id, body, { [METER]: "5" }, null);
        assertEquals(usage.credits, {}, id);
    }
});

Deno.test("cloro empty answer: a results page is billed when any block holds something", async () => {
    const empty = { organicResults: [], peopleAlsoAsk: [] };
    for (
        const [result, billed] of <[Record<string, Json>, boolean][]> [
            [empty, false],
            [{ ...empty, relatedSearches: [{ query: "q" }] }, false],
            [{ ...empty, searchInformation: { totalResults: 0 } }, false],
            [{ ...empty, html: ["https://example.com/page.html"] }, false],
            [{ ...empty, localResultsMoreLink: "https://example.com" }, false],
            [{ ...empty, knowledgeGraph: {} }, false],
            [{ ...empty, organicResults: [{ position: 1 }] }, true],
            [{ ...empty, ads: [{ position: 1 }] }, true],
            [{ ...empty, aioverview: { text: "An overview." } }, true],
            [{ ...empty, knowledgeGraph: { title: "Example Corp" } }, true],
            // a block cloro adds later counts without a change here
            [{ ...empty, someNewBlock: [{ position: 1 }] }, true],
        ]
    ) {
        for (const id of RESULTS_PAGES) {
            const body = { query: "q", country: "US" };
            const { usage } = await run(id, body, { [METER]: "3" }, result);
            assertEquals(usage, {
                credits: billed ? { default: 3 } : {},
                evidence: { call: billed ? 1 : 0 },
            }, `${id} ${JSON.stringify(result)}`);
        }
    }
});

Deno.test("cloro empty answer: a news search is billed for its articles only", async () => {
    const body = { query: "q", country: "US" };
    const none = await run(GOOGLE_NEWS, body, { [METER]: "3" }, {
        newsResults: [],
        html: ["https://example.com/page.html"],
    });
    assertEquals(none.usage, { credits: {}, evidence: { call: 0 } });
    const one = await run(GOOGLE_NEWS, body, { [METER]: "3" }, {
        newsResults: [{ position: 1 }],
    });
    assertEquals(one.usage, { credits: { default: 3 }, evidence: { call: 1 } });
});

Deno.test("cloro empty answer: a product lookup is billed for a product only", async () => {
    const body = { productResultToken: "t" };
    for (const result of <Json[]> [null, {}, { productResults: [] }]) {
        const { usage } = await run(
            GOOGLE_PRODUCT,
            body,
            { [METER]: "3" },
            result,
        );
        assertEquals(usage, { credits: {}, evidence: { RESULT: 0 } });
    }
    const one = await run(GOOGLE_PRODUCT, body, { [METER]: "4" }, {
        productResults: [{ title: "Product A" }],
    });
    assertEquals(one.usage.credits, { default: 4 });
});

Deno.test("cloro estimates: holds match the card before the run", async () => {
    const estimate = async (id: string, body: Record<string, Json>) =>
        (await estimateEndpoint(await testSealedUnit(id), { body })).credits;
    assertEquals(await estimate(CHATGPT, CHATGPT_BODY), { default: 9 });
    assertEquals(
        await estimate("cloro#monitor/google", {
            query: "q",
            country: "US",
            pages: 4,
            include: { aioverview: { markdown: true } },
        }),
        { default: 11 },
    );
    assertEquals(
        await estimate("cloro#monitor/google/news", {
            query: "q",
            country: "US",
        }),
        { default: 3 },
    );
    assertEquals(
        await estimate(AIMODE, { prompt: "p", country: "US" }),
        { default: 4 },
    );
    assertEquals(
        await estimate(BING_AIMODE, {
            prompt: "p",
            country: "US",
            state: "CA",
        }),
        { default: 6 },
    );
    assertEquals(
        await estimate(META_AI, {
            prompt: "p",
            country: "US",
            state: "CA",
        }),
        { default: 6 },
    );
    assertEquals(
        await estimate(BING, {
            query: "q",
            country: "US",
            include: { aioverview: {} },
        }),
        { default: 5 },
    );
    assertEquals(
        await estimate(BING, { query: "q", country: "US", pages: 4 }),
        { default: 9 },
    );
    assertEquals(
        await estimate(GOOGLE_PRODUCT, { productResultToken: "t" }),
        { default: 1 },
    );
});

Deno.test("cloro input: bodies are strict, like the vendor's", async () => {
    await assertRejects(
        () => run(CHATGPT, { prompt: "p", country: "US", unknown: true }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () => run(CHATGPT, { prompt: "p", country: "US", state: "ca" }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () => run(CHATGPT, { prompt: "p", country: "" }),
        Error,
        "INVALID_INPUT",
    );
    // cloro ignores expandProducts since 2026-10-23
    for (const expandProducts of [true, false]) {
        await assertRejects(
            () =>
                run(AIMODE, {
                    prompt: "p",
                    country: "US",
                    include: { expandProducts },
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // Bing AI Mode: no rawResponse, a 3,500-character prompt cap
    for (
        const body of <Record<string, Json>[]> [
            { prompt: "p", country: "US", include: { rawResponse: true } },
            { prompt: "p".repeat(3_501), country: "US" },
            { prompt: "p" },
        ]
    ) {
        await assertRejects(
            () => run(BING_AIMODE, body),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 80),
        );
    }
    // Meta AI: no rawResponse, a 10,000-character prompt cap
    for (
        const body of <Record<string, Json>[]> [
            { prompt: "p", country: "US", include: { rawResponse: true } },
            { prompt: "p".repeat(10_001), country: "US" },
            { prompt: "p" },
        ]
    ) {
        await assertRejects(
            () => run(META_AI, body),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 80),
        );
    }
    // Bing Search: no Google-only fields, 1-10 pages, first from 1, a
    // 3,500-character query cap
    for (
        const body of <Record<string, Json>[]> [
            { query: "q", country: "US", pages: 0 },
            { query: "q", country: "US", pages: 11 },
            { query: "q", country: "US", first: 0 },
            { query: "q", country: "US", device: "mobile" },
            { query: "q", country: "US", state: "CA" },
            { query: "q", gl: "us" },
            { query: "q", country: "US", include: { paaAioverview: true } },
            { query: "q".repeat(3_501), country: "US" },
            { query: "q" },
        ]
    ) {
        await assertRejects(
            () => run(BING, body),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 80),
        );
    }
    // Google product: the token alone, up to 512 characters
    for (
        const body of <Record<string, Json>[]> [
            {},
            { productResultToken: "" },
            { productResultToken: "t".repeat(513) },
            { productResultToken: "t", country: "US" },
        ]
    ) {
        await assertRejects(
            () => run(GOOGLE_PRODUCT, body),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 80),
        );
    }
});

Deno.test("cloro input: localization is required before the wire", async () => {
    for (
        const [id, body] of <[string, Record<string, Json>][]> [
            ["cloro#monitor/aimode", { prompt: "p" }],
            ["cloro#monitor/google/news", { query: "q" }],
            ["cloro#monitor/google", { query: "q" }],
            ["cloro#monitor/google", { country: "US" }],
        ]
    ) {
        await assertRejects(
            () => run(id, body),
            Error,
            "INVALID_INPUT",
            `${id} ${JSON.stringify(body)}`,
        );
    }
    for (
        const [id, body] of <[string, Record<string, Json>][]> [
            ["cloro#monitor/aimode", { prompt: "p", gl: "us" }],
            ["cloro#monitor/google/news", { query: "q", gl: "us" }],
            ["cloro#monitor/google", { query: "q", gl: "us" }],
            ["cloro#monitor/google", {
                url: "https://www.google.com/search?q=x",
            }],
            // a country the engine does not serve is cloro's own 400
            [BING, { query: "q", country: "CN" }],
            [META_AI, { prompt: "p", country: "RU" }],
        ]
    ) {
        const result = await run(id, body);
        assertEquals(result.isProviderError, false);
    }
});

// Run mode by measured latency (2026-09-22 drill, 2026-09-23 run,
// 2026-12-13 drill): the fast engines stay sync, the assistants run async
// on monid's side. Meta AI answers in 7-19 s, but cloro retries inside one
// call, which can take minutes.
const SYNC = ["google", "google/news", "google/product", "aimode", "bing"];
const ASYNC = ["chatgpt", "gemini", "bing/aimode", "meta-ai"];

Deno.test("cloro: every endpoint shares the meter relay and the error digest", async () => {
    const bundle = await testBundle();
    const docs = Object.values(bundle.endpoints).filter((doc) =>
        doc.id.startsWith("cloro#")
    );
    assertEquals(docs.length, 9);
    const keys = (pick: (doc: typeof docs[number]) => unknown) =>
        new Set(docs.map(pick)).size;
    const doc = (engine: string) => bundle.endpoints[`cloro#monitor/${engine}`];
    const relay = doc("google").lifecycle?.start?.$fn.key;
    for (const engine of SYNC) {
        // the provider relay makes the call in start; nothing to poll
        assertEquals(doc(engine).lifecycle?.start?.$fn.key, relay, engine);
        assertEquals(doc(engine).lifecycle?.poll, undefined, engine);
    }
    const ack = doc("chatgpt").lifecycle?.start?.$fn.key;
    for (const engine of ASYNC) {
        // start acknowledges, the poll is the same relay
        assertEquals(doc(engine).lifecycle?.start?.$fn.key, ack, engine);
        assertEquals(doc(engine).lifecycle?.poll?.$fn.key, relay, engine);
    }
    assertEquals(keys((doc) => doc.output?.fromError?.$fn.key), 1);
    // the provider claims nothing: an endpoint with no consolidate of its
    // own would ignore the receipt
    for (const doc of docs) assert(doc.usage.consolidate, doc.id);
    // the answer engines share one empty-answer test
    for (const id of ASSISTANTS) {
        const { evidence, consolidate } = bundle.endpoints[id].usage;
        const first = bundle.endpoints[CHATGPT].usage;
        assertEquals(evidence.$fn.key, first.evidence.$fn.key, id);
        assertEquals(consolidate?.$fn.key, first.consolidate?.$fn.key, id);
    }
    assertEquals(
        doc("bing").usage.consolidate?.$fn.key,
        doc("google").usage.consolidate?.$fn.key,
    );
    // the engines whose only add-on is state targeting share one estimate
    assertEquals(
        doc("bing/aimode").usage.estimate.$fn.key,
        doc("gemini").usage.estimate.$fn.key,
    );
    assertEquals(
        doc("meta-ai").usage.estimate.$fn.key,
        doc("gemini").usage.estimate.$fn.key,
    );
});

Deno.test("cloro run mode: an async engine is acknowledged, then one poll makes the call", async () => {
    const input = { body: CHATGPT_BODY };
    const fixture = await loadFixture(ANSWER);
    fixture.calls[0].res.headers = { [METER]: "11" };
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(CHATGPT),
        input,
        mode: "replay",
        fixture,
    });
    // start does no IO: the chain's one call is still unused after it
    const started = await loaded.start(input);
    assert(started.kind === RunKind.RUNNING, "start acknowledges the run");
    const polled = await loaded.poll(input, started.state);
    assert(polled.kind === RunKind.COMPLETED, "one poll completes it");
    assertEquals(polled.httpStatus, 200);
    assertEquals(polled.usage.credits, { default: 11 });
});

Deno.test({
    name: "cloro#monitor/google live (gated on CLORO_API_KEY)",
    ignore: liveSkip("cloro"),
    fn: async () => {
        const unit = await testSealedUnit("cloro#monitor/google");
        const result = await runEndpoint({
            unit,
            input: {
                body: { query: "project management software", country: "US" },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { call: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
    },
});

// Real recordings (2026-09-21 and 2026-12-13): the receipt settles an
// answer, and an empty one is free whatever the receipt says. They were
// made before cloro removed the 2-credit sync surcharge, so a receipt for an
// answer is 2 credits above the card, and the card rides as mismatch. The
// shopping receipt is 3.5 above (2 for the surcharge, 1.5 for 3 products that
// the card cannot count). An empty answer claims no receipt and has no
// mismatch.
for (
    const recorded of <{
        id: string;
        file: string;
        body: Record<string, Json>;
        receipt: string;
        usage: Json;
    }[]> [
        {
            id: "cloro#monitor/google",
            file: "./endpoints/google/fixtures/recorded-google.json",
            body: { query: "project management software", country: "US" },
            receipt: "5",
            usage: {
                credits: { default: 5 },
                evidence: { call: 1 },
                mismatch: { derived: { default: 3 } },
            },
        },
        {
            id: GOOGLE,
            file: "./endpoints/google/fixtures/recorded-google-empty.json",
            body: { query: "site:example.com zqxvkjwpl", country: "US" },
            receipt: "5",
            usage: { credits: {}, evidence: { call: 0 } },
        },
        {
            id: CHATGPT,
            file: "./endpoints/chatgpt/fixtures/recorded-chatgpt.json",
            body: {
                prompt:
                    "What is the best project management software for small teams?",
                country: "US",
            },
            receipt: "7",
            usage: {
                credits: { default: 7 },
                evidence: { call: 1 },
                mismatch: { derived: { default: 5 } },
            },
        },
        {
            // 3 products x 0.5; the response does not say how many loaded
            id: CHATGPT,
            file: "./endpoints/chatgpt/fixtures/recorded-chatgpt-shopping.json",
            body: {
                prompt: "Recommend exactly 3 running shoes under $150.",
                country: "US",
                include: { shopping: true },
            },
            receipt: "8.5",
            usage: {
                credits: { default: 8.5 },
                evidence: { call: 1 },
                mismatch: { derived: { default: 5 } },
            },
        },
        {
            id: GEMINI,
            file: "./endpoints/gemini/fixtures/recorded-gemini-images.json",
            body: {
                prompt:
                    "Show me photos of a Shiba Inu. Write only one sentence.",
                country: "US",
            },
            receipt: "6",
            usage: {
                credits: { default: 6 },
                evidence: { call: 1 },
                mismatch: { derived: { default: 4 } },
            },
        },
        {
            id: GEMINI,
            file: "./endpoints/gemini/fixtures/recorded-gemini-one-word.json",
            body: {
                prompt: "What is the capital of France? Reply with one word.",
                country: "US",
            },
            receipt: "6",
            usage: { credits: {}, evidence: { call: 0 } },
        },
        {
            id: AIMODE,
            file: "./endpoints/aimode/fixtures/recorded-aimode.json",
            body: { prompt: "best running shoes under $150", country: "US" },
            receipt: "6",
            usage: {
                credits: { default: 6 },
                evidence: { RESULT: 1 },
                mismatch: { derived: { default: 4 } },
            },
        },
        {
            id: BING_AIMODE,
            file: "./endpoints/bing-aimode/fixtures/recorded-bing-aimode.json",
            body: {
                prompt: "What is the best CRM for small businesses?",
                country: "US",
            },
            receipt: "6",
            usage: {
                credits: { default: 6 },
                evidence: { call: 1 },
                mismatch: { derived: { default: 4 } },
            },
        },
        {
            id: BING,
            file: "./endpoints/bing/fixtures/recorded-bing.json",
            body: {
                query: "how to remove rust from cast iron",
                country: "US",
                pages: 2,
                include: { aioverview: { markdown: true } },
            },
            receipt: "9",
            usage: {
                credits: { default: 9 },
                evidence: { call: 1, extra_page: 1, ai_overview: 1 },
                mismatch: { derived: { default: 7 } },
            },
        },
        {
            id: META_AI,
            file: "./endpoints/meta-ai/fixtures/recorded-meta-ai.json",
            body: {
                prompt: "Which CRM do small agencies use most?",
                country: "US",
                include: { markdown: true },
            },
            receipt: "6",
            usage: {
                credits: { default: 6 },
                evidence: { call: 1 },
                mismatch: { derived: { default: 4 } },
            },
        },
        {
            id: META_AI,
            file: "./endpoints/meta-ai/fixtures/recorded-meta-ai-places.json",
            body: {
                prompt:
                    "Which hotels near Zilker Park in Austin do you recommend?",
                country: "US",
                state: "TX",
            },
            receipt: "8",
            usage: {
                credits: { default: 8 },
                evidence: { call: 1, state_targeting: 1 },
                mismatch: { derived: { default: 6 } },
            },
        },
        {
            id: META_AI,
            file: "./endpoints/meta-ai/fixtures/recorded-meta-ai-one-word.json",
            body: {
                prompt: "What is the capital of France? Reply with one word.",
                country: "US",
            },
            receipt: "6",
            usage: { credits: {}, evidence: { call: 0 } },
        },
        {
            id: GOOGLE_PRODUCT,
            file:
                "./endpoints/google-product/fixtures/recorded-google-product.json",
            body: { productResultToken: "removed-from-the-recording" },
            receipt: "3",
            usage: {
                credits: { default: 3 },
                evidence: { RESULT: 1 },
                mismatch: { derived: { default: 1 } },
            },
        },
    ]
) {
    Deno.test(`cloro recorded: ${recorded.file.split("/").at(-1)}`, async () => {
        const unit = await testSealedUnit(recorded.id);
        const fixture = await loadFixture(
            fromFileUrl(new URL(recorded.file, import.meta.url)),
        );
        assertEquals(
            fixture.calls[0].res.headers?.[METER],
            recorded.receipt,
        );
        const result = await runEndpoint({
            unit,
            input: { body: recorded.body },
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage as Json, recorded.usage);
    });
}

// Real recordings (2026-12-13) of the errors a caller meets: each one is
// free, and the message says what to do.
for (
    const recorded of <{
        id: string;
        file: string;
        body: Record<string, Json>;
        status: number;
        code: string;
    }[]> [
        {
            id: META_AI,
            file: "./endpoints/meta-ai/fixtures/recorded-meta-ai-refused.json",
            body: {
                prompt: "What are the best retinol serums?",
                country: "US",
            },
            status: 422,
            code: "PROMPT_REFUSED",
        },
        {
            id: GOOGLE_PRODUCT,
            file:
                "./endpoints/google-product/fixtures/recorded-google-product-expired.json",
            body: { productResultToken: "removed-from-the-recording" },
            status: 410,
            code: "RESOURCE_NOT_FOUND",
        },
        {
            id: GOOGLE_PRODUCT,
            file:
                "./endpoints/google-product/fixtures/recorded-google-product-unknown.json",
            body: { productResultToken: "removed-from-the-recording" },
            status: 404,
            code: "RESOURCE_NOT_FOUND",
        },
    ]
) {
    Deno.test(`cloro recorded: ${recorded.file.split("/").at(-1)}`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(recorded.id),
            input: { body: recorded.body },
            mode: "replay",
            fixture: await loadFixture(
                fromFileUrl(new URL(recorded.file, import.meta.url)),
            ),
        });
        assertEquals(result.httpStatus, recorded.status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            (result.output as Record<string, Json>).code,
            recorded.code,
        );
    });
}
