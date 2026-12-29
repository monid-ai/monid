import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

const SYNC_OK = `${FIXTURES}synthetic-task-sync-ok.json`;
const ASYNC_OK = `${FIXTURES}synthetic-task-async-ok.json`;
const TRANSIENT_POLL = `${FIXTURES}synthetic-task-transient-poll.json`;
const SYNC_FAILED = `${FIXTURES}synthetic-task-failed.json`;
const ASYNC_FAILED = `${FIXTURES}synthetic-task-async-failed.json`;
const SCRAPE_OK = `${FIXTURES}synthetic-scrape-ok.json`;
const SCRAPE_ERR = `${FIXTURES}synthetic-scrape-error.json`;
const UNAUTHORIZED = `${FIXTURES}synthetic-unauthorized.json`;

const CHATGPT = "queryingai#answers/chatgpt";
const PERPLEXITY = "queryingai#answers/perplexity";
const GEMINI = "queryingai#answers/gemini";
const GOOGLE_AIO = "queryingai#answers/google-ai-overviews";
const GOOGLE_AIMODE = "queryingai#answers/google-ai-mode";
const BING_COPILOT = "queryingai#answers/bing-copilot";
const BING_AIMODE = "queryingai#answers/bing-ai-mode";
const META_AI = "queryingai#answers/meta-ai";
const GOOGLE_SEARCH = "queryingai#serp/google/search";
const GOOGLE_NEWS = "queryingai#serp/google/news";
const GOOGLE_PLACES = "queryingai#serp/google/places";
const WEB_SEARCH = "queryingai#search";
const WEB_SCRAPE = "queryingai#scrape";
const AMAZON_SEARCH = "queryingai#commerce/amazon/search";
const AMAZON_PRODUCT = "queryingai#commerce/amazon/product";
const GOOGLE_SHOPPING = "queryingai#commerce/google-shopping/search";
const YOUTUBE_TRANSCRIPT = "queryingai#social/youtube/transcript";
const REDDIT_SEARCH = "queryingai#social/reddit/search";
const META_ADS = "queryingai#ads/meta-ad-library/search";
const GOOGLE_ADS = "queryingai#ads/google-ads-transparency/search";

const TASK_ENDPOINTS = [
    CHATGPT,
    PERPLEXITY,
    GEMINI,
    GOOGLE_AIO,
    GOOGLE_AIMODE,
    BING_COPILOT,
    BING_AIMODE,
    META_AI,
    GOOGLE_SEARCH,
    GOOGLE_NEWS,
    GOOGLE_PLACES,
    WEB_SEARCH,
    AMAZON_SEARCH,
    AMAZON_PRODUCT,
    GOOGLE_SHOPPING,
    YOUTUBE_TRANSCRIPT,
    REDDIT_SEARCH,
    META_ADS,
    GOOGLE_ADS,
];

const ALL_ENDPOINTS = [...TASK_ENDPOINTS, WEB_SCRAPE];

async function runSyncTask(
    id: string,
    body: Record<string, Json>,
    opts: {
        creditsCharged?: number | null;
        response?: Json;
    } = {},
) {
    const unit = await testSealedUnit(id);
    const fixture = await loadFixture(SYNC_OK);
    const resBody = fixture.calls[0].res.body as Record<string, Json>;
    if (opts.creditsCharged === null) {
        delete resBody.credits;
    } else if (opts.creditsCharged !== undefined) {
        resBody.credits = {
            creditsToCharge: opts.creditsCharged,
            creditsCharged: opts.creditsCharged,
        };
    }
    if (opts.response !== undefined) {
        resBody.response = opts.response;
    }
    return runEndpoint({ unit, input: { body }, mode: "replay", fixture });
}

// ---------------------------------------------------------------------------
// 1. Bundle & fn-interning provenance
// ---------------------------------------------------------------------------

Deno.test("queryingai bundle: all 20 endpoints compile and intern shared fns", async () => {
    const bundle = await testBundle();
    assert("queryingai" in bundle.providers);
    for (const id of ALL_ENDPOINTS) {
        assert(id in bundle.endpoints, `missing endpoint ${id}`);
    }

    // All 19 task endpoints share ONE interned start fn and ONE interned poll fn.
    const startKeys = new Set(
        TASK_ENDPOINTS.map((id) =>
            bundle.endpoints[id].lifecycle?.start?.$fn.key
        ),
    );
    const pollKeys = new Set(
        TASK_ENDPOINTS.map((id) =>
            bundle.endpoints[id].lifecycle?.poll?.$fn.key
        ),
    );
    assertEquals(startKeys.size, 1);
    assertEquals(pollKeys.size, 1);
    assert(![...startKeys].includes(undefined));
    assert(![...pollKeys].includes(undefined));

    // /v1/scrape is purely synchronous — no lifecycle hooks.
    assertEquals(bundle.endpoints[WEB_SCRAPE].lifecycle, undefined);

    // Provider-level consolidate and fromError intern once across all 20 endpoints.
    const consolidateKeys = new Set(
        ALL_ENDPOINTS.map((id) =>
            bundle.endpoints[id].usage.consolidate?.$fn.key
        ),
    );
    const errorKeys = new Set(
        ALL_ENDPOINTS.map((id) =>
            bundle.endpoints[id].output?.fromError?.$fn.key
        ),
    );
    assertEquals(consolidateKeys.size, 1);
    assertEquals(errorKeys.size, 1);

    // Gemini, Google AI Overviews and Google AI Mode share identical estimate & evidence fns.
    const googleAnswerEstimateKeys = new Set(
        [GEMINI, GOOGLE_AIO, GOOGLE_AIMODE].map((id) =>
            bundle.endpoints[id].usage.estimate.$fn.key
        ),
    );
    assertEquals(googleAnswerEstimateKeys.size, 1);
});

// ---------------------------------------------------------------------------
// 2. Billing, receipt plucking, mismatch & error handling
// ---------------------------------------------------------------------------

Deno.test("queryingai billing: credits.creditsCharged settles and is plucked from output", async () => {
    const result = await runSyncTask(
        CHATGPT,
        { prompt: "What is Example Corp?", country: "US" },
        { creditsCharged: 1 },
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { answer: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals("credits" in output, false);
    assert("response" in output);
    assert("task" in output);
});

Deno.test("queryingai billing: custom contract claim wins and derived fold rides as mismatch", async () => {
    const result = await runSyncTask(
        CHATGPT,
        { prompt: "What is Example Corp?", country: "US" },
        { creditsCharged: 0.75 },
    );
    assertEquals(result.usage, {
        credits: { default: 0.75 },
        evidence: { answer: 1 },
        mismatch: { derived: { default: 1 } },
    });
});

Deno.test("queryingai billing: absent credits receipt falls back to derived fold", async () => {
    const result = await runSyncTask(
        PERPLEXITY,
        { prompt: "What is Example Corp?", include: { html: true } },
        { creditsCharged: null },
    );
    assertEquals(result.usage, {
        credits: { default: 1.25 },
        evidence: { call: 1, html_page: 1 },
    });
});

Deno.test("queryingai errors: HTTP 401 is zero-billed and normalized", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(UNAUTHORIZED);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "hello" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid or expired API key",
        code: "INVALID_API_KEY",
        raw: fixture.calls[0].res.body,
    });
});

Deno.test("queryingai errors: /v1/scrape 400 error normalizes { error, tag }", async () => {
    const unit = await testSealedUnit(WEB_SCRAPE);
    const fixture = await loadFixture(SCRAPE_ERR);
    const result = await runEndpoint({
        unit,
        input: { body: { urls: ["https://example.com"] } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid request body | unsupported field: summary",
        code: "INVALID_REQUEST_BODY",
        raw: fixture.calls[0].res.body,
    });
});

Deno.test("queryingai errors: sync 200 task FAILED settles zero and extracts code", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(SYNC_FAILED);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "hello" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message:
            "ENGINE_TIMEOUT: The engine did not answer before the task deadline.",
        code: "ENGINE_TIMEOUT",
        raw: fixture.calls[0].res.body,
    });
});

Deno.test("queryingai errors: non-JSON/empty error falls back to default message", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(UNAUTHORIZED);
    fixture.calls[0].res.status = 502;
    fixture.calls[0].res.body = "Bad Gateway";
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "hello" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "querying.ai API error",
        raw: "Bad Gateway",
    });
});

// ---------------------------------------------------------------------------
// 3. Hybrid sync + async lifecycle
// ---------------------------------------------------------------------------

Deno.test("queryingai lifecycle: 202 PENDING polls GET /v1/async/task/{id} to COMPLETED", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "What is Example Corp?", country: "US" } },
        mode: "replay",
        fixture: await loadFixture(ASYNC_OK),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { answer: 1 },
    });
    assertEquals("credits" in (result.output as Record<string, Json>), false);
});

Deno.test("queryingai lifecycle: transient 429/503 poll errors recover cleanly", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "What is Example Corp?", country: "US" } },
        mode: "replay",
        fixture: await loadFixture(TRANSIENT_POLL),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { answer: 1 },
    });
});

Deno.test("queryingai lifecycle: async poll FAILED settles zero as provider error", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(ASYNC_FAILED);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "hello" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "ENGINE_NO_RESULT: The engine returned no usable result.",
        code: "ENGINE_NO_RESULT",
        raw: fixture.calls[1].res.body,
    });
});

Deno.test("queryingai lifecycle: non-2xx non-transient poll (404) settles error with zero usage", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(ASYNC_FAILED);
    fixture.calls[1].res.status = 404;
    fixture.calls[1].res.body = {
        success: false,
        error: { code: "RESOURCE_NOT_FOUND", message: "Task not found" },
    };
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "hello" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Task not found",
        code: "RESOURCE_NOT_FOUND",
        raw: fixture.calls[1].res.body,
    });
});

Deno.test("queryingai lifecycle: 202 without task.id throws infrastructure error", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const fixture = await loadFixture(ASYNC_OK);
    fixture.calls = [fixture.calls[0]];
    fixture.calls[0].res.body = { success: true, task: { status: "PENDING" } };
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { prompt: "hello" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "did not return a task id",
    );
});

Deno.test("queryingai lifecycle: poll without externalRunId fails non-retriably", async () => {
    const unit = await testSealedUnit(CHATGPT);
    const loaded = await loadEndpoint({
        unit,
        input: { body: { prompt: "hello" } },
        mode: "replay",
        fixture: await loadFixture(ASYNC_OK),
    });
    await assertRejects(
        () =>
            loaded.poll({ body: { prompt: "hello" } }, {
                timing: {
                    startedAt: "2026-12-29T12:00:00.000Z",
                    startRequestMs: 10,
                    attempts: 1,
                    pollMsTotal: 0,
                    deadlineAt: "2026-12-29T12:06:00.000Z",
                },
            }),
        Error,
        "without externalRunId",
    );
});

// ---------------------------------------------------------------------------
// 4. Rate card & estimate/evidence checks across ALL 20 endpoints
// ---------------------------------------------------------------------------

const rateCards: {
    label: string;
    id: string;
    body: Record<string, Json>;
    credits: number;
    evidence: Record<string, number>;
    response?: Json;
}[] = [
    // AI Answer Engines (8)
    {
        label: "chatgpt base",
        id: CHATGPT,
        body: { prompt: "best running shoes", country: "US" },
        credits: 1,
        evidence: { answer: 1 },
    },
    {
        label:
            "chatgpt followUps + state + rawHtml + analysis + resolvedPlaces",
        id: CHATGPT,
        body: {
            prompt: "best running shoes",
            country: "US",
            state: "CA",
            followUps: [{ prompt: "which are best for flat feet?" }, {
                select: { button: 0, choices: ["stability"] },
            }],
            include: { rawHtml: true, analysis: true, resolvedPlaces: true },
            brand: "Brooks",
        },
        credits: 6.25,
        evidence: {
            answer: 3,
            place_targeting: 1,
            html_page: 1,
            analysis: 1,
            resolved_places: 1,
        },
    },
    {
        label: "perplexity base",
        id: PERPLEXITY,
        body: { prompt: "best running shoes" },
        credits: 1,
        evidence: { call: 1 },
    },
    {
        label: "perplexity location + html + analysis + resolvedPlaces",
        id: PERPLEXITY,
        body: {
            prompt: "best running shoes",
            location: { latitude: 37.7749, longitude: -122.4194 },
            include: { html: true, analysis: true, resolvedPlaces: true },
        },
        credits: 4.25,
        evidence: {
            call: 1,
            place_targeting: 1,
            html_page: 1,
            analysis: 1,
            resolved_places: 1,
        },
    },
    {
        label: "gemini base (html is free)",
        id: GEMINI,
        body: { prompt: "best running shoes", include: { html: true } },
        credits: 1.25,
        evidence: { call: 1 },
    },
    {
        label: "gemini state + analysis + resolvedPlaces",
        id: GEMINI,
        body: {
            prompt: "best running shoes",
            state: "NY",
            include: { analysis: true, resolvedPlaces: true },
        },
        credits: 4.25,
        evidence: {
            call: 1,
            place_targeting: 1,
            analysis: 1,
            resolved_places: 1,
        },
    },
    {
        label: "google-ai-overviews base",
        id: GOOGLE_AIO,
        body: { query: "best running shoes", country: "US" },
        credits: 1.25,
        evidence: { call: 1 },
    },
    {
        label: "google-ai-overviews location + analysis",
        id: GOOGLE_AIO,
        body: {
            query: "best running shoes",
            location: { latitude: 40.7128, longitude: -74.006 },
            include: { analysis: true },
        },
        credits: 3.25,
        evidence: { call: 1, place_targeting: 1, analysis: 1 },
    },
    {
        label: "google-ai-mode base",
        id: GOOGLE_AIMODE,
        body: { query: "best running shoes", country: "US" },
        credits: 1.25,
        evidence: { call: 1 },
    },
    {
        label: "google-ai-mode state + resolvedPlaces",
        id: GOOGLE_AIMODE,
        body: {
            query: "best running shoes",
            state: "TX",
            include: { resolvedPlaces: true },
        },
        credits: 3.25,
        evidence: { call: 1, place_targeting: 1, resolved_places: 1 },
    },
    {
        label: "bing-copilot base",
        id: BING_COPILOT,
        body: { prompt: "best running shoes" },
        credits: 1,
        evidence: { call: 1 },
    },
    {
        label: "bing-copilot location + html + resolvedPlaces",
        id: BING_COPILOT,
        body: {
            prompt: "best running shoes",
            location: { latitude: 47.6062, longitude: -122.3321 },
            include: { html: true, resolvedPlaces: true },
        },
        credits: 3.25,
        evidence: {
            call: 1,
            place_targeting: 1,
            html_page: 1,
            resolved_places: 1,
        },
    },
    {
        label: "bing-ai-mode base",
        id: BING_AIMODE,
        body: { query: "best running shoes" },
        credits: 1.25,
        evidence: { call: 1 },
    },
    {
        label: "bing-ai-mode state + resolvedPlaces",
        id: BING_AIMODE,
        body: {
            query: "best running shoes",
            state: "WA",
            include: { resolvedPlaces: true },
        },
        credits: 3.25,
        evidence: { call: 1, place_targeting: 1, resolved_places: 1 },
    },
    {
        label: "meta-ai base",
        id: META_AI,
        body: { prompt: "best running shoes" },
        credits: 1,
        evidence: { call: 1 },
    },
    {
        label: "meta-ai html + resolvedPlaces",
        id: META_AI,
        body: {
            prompt: "best running shoes",
            include: { html: true, resolvedPlaces: true },
        },
        credits: 2.25,
        evidence: { call: 1, html_page: 1, resolved_places: 1 },
    },
    // SERP & Search (4)
    {
        label: "google/search default live 1 page",
        id: GOOGLE_SEARCH,
        body: { query: "best running shoes", country: "US" },
        credits: 0.4,
        evidence: { page: 2 },
    },
    {
        label: "google/search gotoMode none 1 page",
        id: GOOGLE_SEARCH,
        body: { query: "best running shoes", gotoMode: "none" },
        credits: 0.2,
        evidence: { page: 1 },
    },
    {
        label:
            "google/search live 3 pages + state + include.aiOverview + desktop render",
        id: GOOGLE_SEARCH,
        body: {
            query: "best running shoes",
            pages: 3,
            state: "CA",
            render: true,
            include: { html: true, aiOverview: true },
        },
        credits: 5.8,
        evidence: {
            page: 6,
            place_targeting: 2,
            ai_overview: 2,
            render_page: 2,
        },
    },
    {
        label: "google/search mobile include.html auto-renders page 1",
        id: GOOGLE_SEARCH,
        body: {
            query: "best running shoes",
            device: "mobile",
            gotoMode: "none",
            include: { html: true },
        },
        credits: 0.5,
        evidence: { page: 1, render_page: 1 },
    },
    {
        label: "google/search standalone aiOverview flat 1 credit",
        id: GOOGLE_SEARCH,
        body: { query: "best running shoes", aiOverview: true },
        credits: 1,
        evidence: { standalone_ai_overview: 1 },
    },
    {
        label: "google/news 1 page",
        id: GOOGLE_NEWS,
        body: { query: "electric vehicle tariffs", country: "US" },
        credits: 1,
        evidence: { PAGE: 1 },
    },
    {
        label: "google/news 3 pages",
        id: GOOGLE_NEWS,
        body: { query: "electric vehicle tariffs", pages: 3 },
        credits: 3,
        evidence: { PAGE: 3 },
        response: {
            pageResults: [{ page: 1 }, { page: 2 }, { page: 3 }],
        },
    },
    {
        label: "google/places default 20 -> 1 page",
        id: GOOGLE_PLACES,
        body: { query: "Reno attorney", city: "Reno, Nevada, United States" },
        credits: 1,
        evidence: { PAGE: 1 },
    },
    {
        label: "google/places limit 45 -> 3 pages",
        id: GOOGLE_PLACES,
        body: { query: "Reno attorney", limit: 45 },
        credits: 3,
        evidence: { PAGE: 3 },
    },
    {
        label: "google/places explicit page 2 -> 1 page",
        id: GOOGLE_PLACES,
        body: { query: "Reno attorney", page: 2 },
        credits: 1,
        evidence: { PAGE: 1 },
    },
    {
        label: "web search standard",
        id: WEB_SEARCH,
        body: { query: "how do heat pumps work" },
        credits: 0.5,
        evidence: { call: 1 },
    },
    {
        label: "web search pro",
        id: WEB_SEARCH,
        body: { query: "how do heat pumps work", type: "pro", numResults: 5 },
        credits: 2,
        evidence: { call: 1, pro_upgrade: 1 },
    },
    // Commerce (3)
    {
        label: "amazon search",
        id: AMAZON_SEARCH,
        body: { query: "wireless earbuds", limit: 20, sort: "best_selling" },
        credits: 1,
        evidence: { CALL: 1 },
    },
    {
        label: "amazon product",
        id: AMAZON_PRODUCT,
        body: { productId: "B0BQPNMXQV" },
        credits: 1,
        evidence: { CALL: 1 },
    },
    {
        label: "google shopping search",
        id: GOOGLE_SHOPPING,
        body: { query: "wireless earbuds", limit: 20 },
        credits: 2,
        evidence: { CALL: 1 },
    },
    // Social (2)
    {
        label: "youtube transcript",
        id: YOUTUBE_TRANSCRIPT,
        body: { videoId: "dQw4w9WgXcQ", languages: ["en"] },
        credits: 0.5,
        evidence: { CALL: 1 },
    },
    {
        label: "reddit search",
        id: REDDIT_SEARCH,
        body: {
            query: "running shoes for flat feet",
            subreddit: "RunningShoeGeeks",
            sort: "top",
        },
        credits: 0.5,
        evidence: { CALL: 1 },
    },
    // Ad Libraries (2)
    {
        label: "meta ad library default limit 30",
        id: META_ADS,
        body: { query: "wireless earbuds", country: "US" },
        credits: 0.5,
        evidence: { RESULT: 30 },
        response: { returnedCount: 30, ads: [] },
    },
    {
        label: "meta ad library limit 65 -> 3 batches (1.5 credits)",
        id: META_ADS,
        body: { query: "wireless earbuds", limit: 65 },
        credits: 1.5,
        evidence: { RESULT: 65 },
        response: { returnedCount: 65, ads: [] },
    },
    {
        label: "google ads transparency default limit 30",
        id: GOOGLE_ADS,
        body: { domain: "nike.com", country: "US" },
        credits: 0.5,
        evidence: { ad_batch: 30 },
        response: { returnedCount: 30, ads: [] },
    },
    {
        label: "google ads transparency limit 60 with details",
        id: GOOGLE_ADS,
        body: { domain: "nike.com", limit: 60, details: true },
        credits: 7,
        evidence: { ad_batch: 60, detailed_ad_batch: 60 },
        response: { returnedCount: 60, detailedCount: 60, ads: [] },
    },
];

for (const card of rateCards) {
    Deno.test(`queryingai rate card: ${card.label}`, async () => {
        const unit = await testSealedUnit(card.id);
        const est = await estimateEndpoint(unit, { body: card.body });
        assertEquals(est.credits, { default: card.credits });
        assertEquals(est.evidence, card.evidence);

        const result = await runSyncTask(card.id, card.body, {
            creditsCharged: card.credits,
            ...(card.response !== undefined ? { response: card.response } : {}),
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: card.credits },
            evidence: card.evidence,
        });
    });
}

// Evidence fallback branches (ads array fallback & google-news fallback)
Deno.test("queryingai evidence fallbacks: meta/google ads without returnedCount & news without pageResults", async () => {
    const metaFallback = await runSyncTask(
        META_ADS,
        { query: "shoes" },
        { creditsCharged: null, response: { ads: [{ id: "1" }, { id: "2" }] } },
    );
    assertEquals(metaFallback.usage, {
        credits: { default: 0.5 },
        evidence: { RESULT: 2 },
    });

    const metaEmpty = await runSyncTask(
        META_ADS,
        { query: "shoes" },
        { creditsCharged: null, response: {} },
    );
    assertEquals(metaEmpty.usage, {
        credits: { default: 0.5 },
        evidence: { RESULT: 1 },
    });

    const gAdsFallback = await runSyncTask(
        GOOGLE_ADS,
        { domain: "nike.com" },
        { creditsCharged: null, response: { ads: [{ id: "1" }] } },
    );
    assertEquals(gAdsFallback.usage, {
        credits: { default: 0.5 },
        evidence: { ad_batch: 1 },
    });

    const gAdsEmpty = await runSyncTask(
        GOOGLE_ADS,
        { domain: "nike.com" },
        { creditsCharged: null, response: {} },
    );
    assertEquals(gAdsEmpty.usage, {
        credits: { default: 0.5 },
        evidence: { ad_batch: 1 },
    });

    const newsFallback = await runSyncTask(
        GOOGLE_NEWS,
        { query: "tariffs", pages: 2 },
        { creditsCharged: null, response: { articles: [] } },
    );
    assertEquals(newsFallback.usage, {
        credits: { default: 2 },
        evidence: { PAGE: 2 },
    });
});

// /v1/scrape estimate deduplication & settled evidence
Deno.test("queryingai#scrape: estimate deduplicates URLs, evidence bills only succeeded results", async () => {
    const unit = await testSealedUnit(WEB_SCRAPE);

    // Duplicate URLs deduplicate to 2 pages -> 0.6 credits
    const est = await estimateEndpoint(unit, {
        body: {
            urls: [
                "https://example.com/guide",
                "https://example.com/guide",
                "https://example.com/other",
            ],
            markdown: true,
        },
    });
    assertEquals(est, {
        credits: { default: 0.6 },
        evidence: { PAGE: 2 },
    });

    // Partial delivery: 2 requested, 1 succeeded -> 0.3 credits
    const ok = await runEndpoint({
        unit,
        input: {
            body: {
                urls: [
                    "https://example.com/guide",
                    "https://example.com/missing",
                ],
                markdown: true,
            },
        },
        mode: "replay",
        fixture: await loadFixture(SCRAPE_OK),
    });
    assertEquals(ok.httpStatus, 200);
    assertEquals(ok.isProviderError, false);
    assertEquals(ok.usage, {
        credits: { default: 0.3 },
        evidence: { PAGE: 1 },
    });

    // Zero delivered results -> 0 credits
    const emptyFixture = await loadFixture(SCRAPE_OK);
    (emptyFixture.calls[0].res.body as Record<string, Json>).results = [];
    const empty = await runEndpoint({
        unit,
        input: { body: { urls: ["https://example.com/missing"] } },
        mode: "replay",
        fixture: emptyFixture,
    });
    assertEquals(empty.usage, {
        credits: {},
        evidence: { PAGE: 0 },
    });
});

// ---------------------------------------------------------------------------
// 5. Input validation & shared-key tenant isolation
// ---------------------------------------------------------------------------

Deno.test("queryingai input gates: rejects invalid bounds, deferred gotoMode and cross-tenant fields", async () => {
    const chatgpt = await testSealedUnit(CHATGPT);
    for (
        const badBody of <Record<string, Json>[]> [
            { prompt: "" },
            {
                prompt: "hi",
                continueFrom: "11111111-1111-1111-1111-111111111111",
            },
            { prompt: "hi", idempotencyKey: "shared-key-collision" },
            { prompt: "hi", webhook: { url: "https://attacker.example/hook" } },
            { prompt: "hi", country: "USA" },
        ]
    ) {
        await assertRejects(
            () => estimateEndpoint(chatgpt, { body: badBody }),
            Error,
            undefined,
            JSON.stringify(badBody),
        );
    }

    const googleSearch = await testSealedUnit(GOOGLE_SEARCH);
    await assertRejects(
        () =>
            estimateEndpoint(googleSearch, {
                body: { query: "shoes", gotoMode: "deferred" },
            }),
    );

    const scrape = await testSealedUnit(WEB_SCRAPE);
    await assertRejects(
        () => estimateEndpoint(scrape, { body: { urls: [] } }),
    );

    // Mutually exclusive selector unions fail locally as INVALID_INPUT.
    for (
        const [id, badBodies] of <[string, Record<string, Json>[]][]> [
            [GOOGLE_AIO, [{}, {
                query: "shoes",
                url: "https://www.google.com/search?q=shoes",
            }]],
            [GOOGLE_AIMODE, [{}, {
                query: "shoes",
                url: "https://www.google.com/search?q=shoes",
            }]],
            [GOOGLE_SEARCH, [{}, {
                query: "shoes",
                url: "https://www.google.com/search?q=shoes",
            }]],
            [GOOGLE_PLACES, [{ query: "Reno attorney", page: 2, limit: 40 }]],
            [YOUTUBE_TRANSCRIPT, [{}, {
                videoId: "dQw4w9WgXcQ",
                url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            }]],
            [META_ADS, [
                {},
                { pageIds: ["12345"] },
                { pageId: "12345", pageIds: ["67890"] },
                { query: "shoes", pageId: "12345", pageIds: ["67890"] },
            ]],
            [GOOGLE_ADS, [
                {},
                {
                    domain: "nike.com",
                    advertiserId: "AR16396071307843731457",
                },
                {
                    advertiserId: "AR16396071307843731457",
                    advertiserIds: ["AR16396071307843731457"],
                },
            ]],
            [AMAZON_SEARCH, [{}, {
                query: "earbuds",
                url: "https://www.amazon.com/s?k=earbuds",
            }]],
            [AMAZON_PRODUCT, [{}, {
                productId: "B0BQPNMXQV",
                url: "https://www.amazon.com/dp/B0BQPNMXQV",
            }]],
            [REDDIT_SEARCH, [{ query: "!!!" }, { query: "   " }]],
        ]
    ) {
        const unit = await testSealedUnit(id);
        for (const badBody of badBodies) {
            await assertRejects(
                () => estimateEndpoint(unit, { body: badBody }),
                Error,
                undefined,
                `${id} ${JSON.stringify(badBody)}`,
            );
        }
    }

    // Valid selector arms pass local validation & materialize binding defaults.
    const metaAds = await testSealedUnit(META_ADS);
    assertEquals(
        await estimateEndpoint(metaAds, {
            body: { query: "shoes", pageIds: ["12345"] },
        }),
        { credits: { default: 0.5 }, evidence: { RESULT: 30 } },
    );
    assertEquals(
        await estimateEndpoint(metaAds, {
            body: { pageId: "12345", query: "shoes" },
        }),
        { credits: { default: 0.5 }, evidence: { RESULT: 30 } },
    );

    const reddit = await testSealedUnit(REDDIT_SEARCH);
    assertEquals(
        await estimateEndpoint(reddit, { body: { query: "러닝화 추천" } }),
        { credits: { default: 0.5 }, evidence: { CALL: 1 } },
    );
});

Deno.test("queryingai schemas: binding defaults preserve field descriptions", async () => {
    const bundle = await testBundle();
    const checkPropDesc = (id: string, prop: string) => {
        const schema = bundle.endpoints[id].input.schema.body as Record<
            string,
            unknown
        >;
        const branches = Array.isArray(schema.anyOf)
            ? schema.anyOf as Record<string, unknown>[]
            : [schema];
        const matching = branches.filter((b) => {
            const props = b.properties as
                | Record<string, Record<string, unknown>>
                | undefined;
            return props !== undefined && prop in props;
        });
        assert(matching.length > 0, `${id} missing property ${prop}`);
        for (const branch of matching) {
            const props = branch.properties as Record<
                string,
                Record<string, unknown>
            >;
            assert(
                typeof props[prop].description === "string" &&
                    props[prop].description.length > 0,
                `${id}.${prop} lost its description`,
            );
        }
    };
    checkPropDesc(GOOGLE_NEWS, "pages");
    checkPropDesc(GOOGLE_SEARCH, "pages");
    checkPropDesc(GOOGLE_PLACES, "limit");
    checkPropDesc(META_ADS, "limit");
    checkPropDesc(GOOGLE_ADS, "limit");
});

// ---------------------------------------------------------------------------
// 6. Gated live tests across all 20 endpoints (auto-skip without key)
// ---------------------------------------------------------------------------

const liveCases: { id: string; body: Record<string, Json> }[] = [
    {
        id: CHATGPT,
        body: { prompt: "What is the capital of France?", country: "US" },
    },
    {
        id: PERPLEXITY,
        body: { prompt: "What is the capital of France?", country: "US" },
    },
    {
        id: GEMINI,
        body: { prompt: "What is the capital of France?", country: "US" },
    },
    {
        id: GOOGLE_AIO,
        body: { query: "how do heat pumps work", country: "US" },
    },
    {
        id: GOOGLE_AIMODE,
        body: { query: "how do heat pumps work", country: "US" },
    },
    {
        id: BING_COPILOT,
        body: { prompt: "What is the capital of France?", country: "US" },
    },
    {
        id: BING_AIMODE,
        body: { query: "how do heat pumps work", country: "US" },
    },
    {
        id: META_AI,
        body: { prompt: "What is the capital of France?", country: "US" },
    },
    {
        id: GOOGLE_SEARCH,
        body: { query: "best running shoes", country: "US" },
    },
    {
        id: GOOGLE_NEWS,
        body: { query: "semiconductor industry", country: "US" },
    },
    {
        id: GOOGLE_PLACES,
        body: {
            query: "coffee shop",
            city: "San Francisco, California, United States",
            country: "US",
        },
    },
    {
        id: WEB_SEARCH,
        body: {
            query: "querying.ai API documentation",
            type: "standard",
            numResults: 3,
        },
    },
    {
        id: WEB_SCRAPE,
        body: { urls: ["https://example.com"], markdown: true },
    },
    {
        id: AMAZON_SEARCH,
        body: { query: "wireless earbuds", limit: 5 },
    },
    {
        id: AMAZON_PRODUCT,
        body: { productId: "B0CHWRXH8B" },
    },
    {
        id: GOOGLE_SHOPPING,
        body: { query: "wireless earbuds", limit: 5 },
    },
    {
        id: YOUTUBE_TRANSCRIPT,
        body: { videoId: "dQw4w9WgXcQ", languages: ["en"], maxSegments: 10 },
    },
    {
        id: REDDIT_SEARCH,
        body: { query: "running shoes", limit: 5 },
    },
    {
        id: META_ADS,
        body: { query: "running shoes", country: "US", limit: 5 },
    },
    {
        id: GOOGLE_ADS,
        body: { domain: "nike.com", country: "US", limit: 5 },
    },
];

for (const live of liveCases) {
    Deno.test({
        name: `${live.id} live: executes and settles against rate card`,
        ignore: liveSkip("queryingai"),
        fn: async () => {
            const unit = await testSealedUnit(live.id);
            const result = await runEndpoint({
                unit,
                input: { body: live.body },
                mode: "live",
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            assert((result.usage.credits.default ?? 0) > 0);
            if (live.id !== WEB_SCRAPE) {
                assertEquals(
                    "credits" in (result.output as Record<string, Json>),
                    false,
                );
            }
            assertEquals(
                result.usage.mismatch,
                undefined,
                `${live.id} billing mismatch: ${JSON.stringify(result.usage)}`,
            );
        },
    });
}
