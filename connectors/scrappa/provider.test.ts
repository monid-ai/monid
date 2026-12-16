import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { getPath, type Json, type RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * THE scrappa suite: the billing, input and error behavior every endpoint
 * inherits from `provider.ts`, plus the rate table. Each endpoint keeps its
 * own recorded happy fixture and `endpoint.test.ts` under
 * `endpoints/<family>/<name>/`.
 *
 * Scrappa's meter is the `X-Credits-Charged` response header, relayed by the
 * provider's lifecycle start into state and claimed by `usage.consolidate`.
 * Every billing test below supplies its own header over a recorded body, the
 * way the cloro suite does.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput>;
const ENDPOINTS = `${HERE}endpoints/`;
const METER = "x-credits-charged";

const inputFor = (id: string): RunInput => {
    const input = INPUTS[id.split("#")[1]];
    assert(input !== undefined, `${id}: no input in test-inputs.json`);
    return input;
};

/**
 * Scrappa's draw per endpoint, as LITERALS on purpose (litescrape, clay
 * D7a): deriving them from each doc's own model would make this test a
 * tautology. One credit per successful call everywhere in this connector;
 * `web-scraper/crawl` is one credit per page (its test input asks for 2);
 * `maps/reviews` is one credit per page (`pages`, default 1). Source: the vendor OpenAPI
 * `x-credits` of each operation, read 2026-12-08, and live calls the same
 * day. A new endpoint must state its row here.
 */
const RATE: Record<string, number> = {
    "scrappa#amazon/product/{asin}": 1,
    "scrappa#amazon/search": 1,
    "scrappa#baidu/search": 1,
    "scrappa#bluesky/profile": 1,
    "scrappa#bluesky/search-posts": 1,
    "scrappa#bluesky/user-posts": 1,
    "scrappa#facebook-ad-library/advertisers": 1,
    "scrappa#facebook-ad-library/search": 1,
    "scrappa#facebook/page": 1,
    "scrappa#facebook/post": 1,
    "scrappa#facebook/profile/feed": 1,
    "scrappa#flights/one-way": 1,
    "scrappa#flights/v2/round-trip": 1,
    "scrappa#geizhals/product": 1,
    "scrappa#geizhals/search": 1,
    "scrappa#google-hotels/search": 1,
    "scrappa#google-trends/interest": 1,
    "scrappa#google-trends/trending-now": 1,
    "scrappa#google/jobs": 1,
    "scrappa#google/news": 1,
    "scrappa#google/shopping": 1,
    "scrappa#idealista/search": 1,
    "scrappa#idealo/search": 1,
    "scrappa#images": 1,
    "scrappa#immobilienscout24/search": 1,
    "scrappa#immowelt/search": 1,
    "scrappa#indeed/jobs": 1,
    "scrappa#instagram/post": 1,
    "scrappa#instagram/post/comments": 1,
    "scrappa#instagram/user": 1,
    "scrappa#instagram/user/posts": 1,
    "scrappa#instagram/user/reels": 1,
    "scrappa#kununu/reviews": 1,
    "scrappa#kununu/search": 1,
    "scrappa#linkedin/company": 1,
    "scrappa#linkedin/company/posts": 1,
    "scrappa#linkedin/profile": 1,
    "scrappa#maps/advanced-search": 1,
    "scrappa#maps/business-details": 1,
    "scrappa#maps/reviews": 1,
    "scrappa#maps/simple-search": 1,
    "scrappa#pinterest/search": 1,
    "scrappa#reddit/post/comments": 1,
    "scrappa#reddit/search/posts": 1,
    "scrappa#reddit/search/subreddits": 1,
    "scrappa#reddit/subreddit": 1,
    "scrappa#reddit/subreddit/posts": 1,
    "scrappa#reddit/user/posts": 1,
    "scrappa#reddit/user/profile": 1,
    "scrappa#search-light/autocomplete": 1,
    "scrappa#taobao/search": 1,
    "scrappa#telegram/channels/{username}/posts": 1,
    "scrappa#threads/profile": 1,
    "scrappa#threads/search": 1,
    "scrappa#tiktok/challenges/posts": 1,
    "scrappa#tiktok/comments/list": 1,
    "scrappa#tiktok/feed/search": 1,
    "scrappa#tiktok/transcript": 1,
    "scrappa#tiktok/trending/hashtags": 1,
    "scrappa#tiktok/user/posts": 1,
    "scrappa#tiktok/user/profile": 1,
    "scrappa#tiktok/user/search": 1,
    "scrappa#tiktok/video": 1,
    "scrappa#trustpilot/company-details": 1,
    "scrappa#trustpilot/company-reviews": 1,
    "scrappa#trustpilot/company-search": 1,
    "scrappa#vinted/search": 1,
    "scrappa#web-scraper": 1,
    "scrappa#web-scraper/crawl": 2,
    "scrappa#web-scraper/impressum": 1,
    "scrappa#web-scraper/map": 1,
    "scrappa#x-twitter/profile": 1,
    "scrappa#x-twitter/tweet": 1,
    "scrappa#x-twitter/tweet/conversation": 1,
    "scrappa#x-twitter/user/tweets": 1,
    "scrappa#youtube/comments": 1,
    "scrappa#youtube/search": 1,
    "scrappa#youtube/transcript": 1,
    "scrappa#youtube/video": 1,
};

/** The endpoints whose card counts pages instead of calls. */
const PAGE_ENDPOINTS = ["scrappa#maps/reviews", "scrappa#web-scraper/crawl"];

/** Replay a recorded happy body for `id` with the given meter header. */
const SIMPLE = "scrappa#maps/simple-search";
const SIMPLE_FIXTURE =
    `${ENDPOINTS}google/maps-simple-search/fixtures/happy.json`;

async function runWithMeter(
    id: string,
    fixturePath: string,
    input: RunInput,
    header: string | undefined,
) {
    const fixture = await loadFixture(fixturePath);
    // replay matches the exact wire url, so a different input needs its own:
    // the endpoint's url plus the query the engine will send
    const query = new URLSearchParams(
        Object.entries(input.queryParams ?? {}).map((
            [key, value],
        ) => [key, String(value)]),
    );
    fixture.calls[0].req.url = `https://scrappa.co/api/${
        id.split("#")[1]
    }?${query}`;
    if (header === undefined) delete fixture.calls[0].res.headers;
    else fixture.calls[0].res.headers = { [METER]: header };
    return await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture,
    });
}

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

// ---------------------------------------------------------------------------
// the catalog and the rate table
// ---------------------------------------------------------------------------

Deno.test("scrappa docs: every endpoint is in the rate table and has an input", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("scrappa#"))
        .sort();
    assertEquals(ids.length, 79);
    assertEquals(Object.keys(RATE).sort(), ids);
    assertEquals(
        Object.keys(INPUTS).map((path) => `scrappa#${path}`).sort(),
        ids,
    );
});

Deno.test("scrappa rate table: the estimate holds the card's draw for every endpoint", async () => {
    for (const [id, credits] of Object.entries(RATE)) {
        const estimate = await estimateEndpoint(
            await testSealedUnit(id),
            inputFor(id),
        );
        assertEquals(estimate.credits, { default: credits }, id);
    }
});

Deno.test("scrappa#maps/reviews estimate: one credit per page asked for", async () => {
    const unit = await testSealedUnit("scrappa#maps/reviews");
    const businessId = "0x47a84fc5bf21b03b:0xf818de9470d552a1";
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { business_id: businessId },
        }),
        { credits: { default: 1 }, evidence: { PAGE: 1 } },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { business_id: businessId, pages: 5 },
        }),
        { credits: { default: 5 }, evidence: { PAGE: 5 } },
    );
});

Deno.test("scrappa#web-scraper/crawl estimate: one credit per page asked for", async () => {
    const unit = await testSealedUnit("scrappa#web-scraper/crawl");
    assertEquals(
        await estimateEndpoint(unit, {
            body: { url: "https://example.com" },
        }),
        { credits: { default: 10 }, evidence: { PAGE: 10 } },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            body: { url: "https://example.com", limit: 50 },
        }),
        { credits: { default: 50 }, evidence: { PAGE: 50 } },
    );
});

Deno.test("scrappa#web-scraper/crawl billing: a browser page settles at the stated charge", async () => {
    const id = "scrappa#web-scraper/crawl";
    const fixture = await loadFixture(
        `${ENDPOINTS}web/web-crawl-site/fixtures/happy.json`,
    );
    // two pages, one of them rendered in a browser (3 credits): 1 + 3
    fixture.calls[0].res.headers = { [METER]: "4" };
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { PAGE: 4 },
    });
});

Deno.test("scrappa#web-scraper/crawl billing: without the header the returned pages stand in", async () => {
    const id = "scrappa#web-scraper/crawl";
    const fixture = await loadFixture(
        `${ENDPOINTS}web/web-crawl-site/fixtures/happy.json`,
    );
    // the crawl asked for two pages but returned one, and no meter came back
    fixture.calls[0].res.headers = {};
    const body = fixture.calls[0].res.body as { data: { pages: Json[] } };
    body.data.pages = body.data.pages.slice(0, 1);
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { PAGE: 1 },
    });
});

// ---------------------------------------------------------------------------
// the meter: X-Credits-Charged settles the bill
// ---------------------------------------------------------------------------

Deno.test("scrappa billing: the stated charge settles, equal to the card", async () => {
    const result = await runWithMeter(
        SIMPLE,
        SIMPLE_FIXTURE,
        inputFor(SIMPLE),
        "1",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test("scrappa billing: a charge the card does not know settles as charged, the card rides as mismatch", async () => {
    const result = await runWithMeter(
        SIMPLE,
        SIMPLE_FIXTURE,
        inputFor(SIMPLE),
        "3",
    );
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { RESULT: 1 },
        mismatch: { derived: { default: 1 } },
    });
});

Deno.test("scrappa billing: a 2xx the vendor states was free settles at zero", async () => {
    // Google Jobs answered an empty 200 at no charge on 2026-12-08
    const result = await runWithMeter(
        SIMPLE,
        SIMPLE_FIXTURE,
        inputFor(SIMPLE),
        "0",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("scrappa billing: a missing or malformed header leaves the card to settle", async () => {
    for (const header of [undefined, "", "abc", "-1", "1.5"]) {
        const result = await runWithMeter(
            SIMPLE,
            SIMPLE_FIXTURE,
            inputFor(SIMPLE),
            header,
        );
        assertEquals(result.isProviderError, false, String(header));
        assertEquals(
            result.usage,
            { credits: { default: 1 }, evidence: { RESULT: 1 } },
            String(header),
        );
    }
});

Deno.test("scrappa#maps/reviews billing: one credit per page the vendor fetched", async () => {
    const fixture = `${ENDPOINTS}google/maps-reviews/fixtures/happy.json`;
    const input = {
        queryParams: {
            business_id: "0x47a84fc5bf21b03b:0xf818de9470d552a1",
            pages: 3,
        },
    };
    // all three pages fetched
    assertEquals(
        (await runWithMeter("scrappa#maps/reviews", fixture, input, "3"))
            .usage,
        { credits: { default: 3 }, evidence: { PAGE: 3 } },
    );
    // the feed ended after two pages: charged for two, and the evidence says so
    assertEquals(
        (await runWithMeter("scrappa#maps/reviews", fixture, input, "2"))
            .usage,
        { credits: { default: 2 }, evidence: { PAGE: 2 } },
    );
    // no header: the pages asked for stand in
    assertEquals(
        (await runWithMeter("scrappa#maps/reviews", fixture, input, undefined))
            .usage,
        { credits: { default: 3 }, evidence: { PAGE: 3 } },
    );
});

/** The compiled fn key at `path` of an endpoint doc, undefined when absent. */
const fnKeyAt = (doc: unknown, path: string[]): string | undefined => {
    let node = doc as Record<string, unknown> | undefined;
    for (const step of path) {
        node = node?.[step] as Record<string, unknown> | undefined;
    }
    return (node as { $fn?: { key?: string } } | undefined)?.$fn?.key;
};

/** The hooks every scrappa endpoint inherits from the provider. */
const INHERITED_HOOKS = [
    ["auth", "inject"],
    ["input", "toRequest"],
    ["lifecycle", "start"],
    ["output", "fromError"],
    ["usage", "consolidate"],
] as const;

Deno.test("scrappa provenance: every endpoint shares the provider's fn keys", async () => {
    const bundle = await testBundle();
    const docs = Object.entries(bundle.endpoints).filter(([id]) =>
        id.startsWith("scrappa#")
    );
    assert(docs.length > 0, "the bundle holds scrappa endpoints");
    // the per-page reads override the hold and the evidence and inherit
    // everything else
    const OVERRIDDEN = new Set(["usage.estimate", "usage.evidence"]);
    assertEquals(docs.length, Object.keys(RATE).length);
    const flat = docs.filter(([id]) => !PAGE_ENDPOINTS.includes(id));
    const paged = docs.filter(([id]) => PAGE_ENDPOINTS.includes(id));
    assertEquals(paged.length, PAGE_ENDPOINTS.length);
    const reference = flat[0][1];
    const shared = [
        ...INHERITED_HOOKS.map((path) => [...path]),
        ["usage", "estimate"],
        ["usage", "evidence"],
    ];
    for (const path of shared) {
        const expected = fnKeyAt(reference, path);
        assert(expected !== undefined, `${path.join(".")}: no compiled fn`);
        for (const [id, doc] of flat) {
            assertEquals(
                fnKeyAt(doc, path),
                expected,
                `${id}: ${path.join(".")} is not the provider's`,
            );
        }
        const key = path.join(".");
        for (const [id, doc] of paged) {
            if (OVERRIDDEN.has(key)) {
                assert(
                    fnKeyAt(doc, path) !== expected,
                    `${id}: ${key} must be its own`,
                );
            } else {
                assertEquals(
                    fnKeyAt(doc, path),
                    expected,
                    `${id}: ${key} is not the provider's`,
                );
            }
        }
    }
});

// ---------------------------------------------------------------------------
// input
// ---------------------------------------------------------------------------

Deno.test("scrappa input: booleans reach the wire as 1 and 0", async () => {
    const id = "scrappa#google-trends/trending-now";
    const fixturePath =
        `${ENDPOINTS}google/google-trends-trending-now/fixtures/happy.json`;
    // the recorded request carries only_active=1, and replay matches the
    // exact url, so a `true` that travelled as "true" would not replay
    const recorded = await loadFixture(fixturePath);
    assert(
        recorded.calls[0].req.url.includes("only_active=1"),
        "the recording was made with a boolean",
    );
    const on = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor("scrappa#google-trends/trending-now"),
        mode: "replay",
        fixture: recorded,
    });
    assertEquals(on.isProviderError, false);
    // and `false` travels as 0
    const off = await loadFixture(fixturePath);
    off.calls[0].req.url = off.calls[0].req.url.replace(
        "only_active=1",
        "only_active=0",
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: {
            queryParams: {
                ...(inputFor(id).queryParams as Record<string, Json>),
                only_active: false,
            },
        },
        mode: "replay",
        fixture: off,
    });
    assertEquals(result.isProviderError, false);
});

Deno.test("scrappa input: unknown keys, missing required keys and bad values are refused before the wire", async () => {
    await rejects("scrappa#google/news", { queryParams: { q: "x", nope: 1 } });
    await rejects("scrappa#images", { queryParams: {} });
    await rejects("scrappa#amazon/product/{asin}", {
        pathParams: { asin: "B0BQPNMXQV" },
        queryParams: { domain: "FR" },
    });
    await rejects("scrappa#flights/one-way", {
        queryParams: { origin: "BERLIN", destination: "LHR" },
    });
});

/**
 * Every cursor a recorded response hands out: [endpoint folder, id, the
 * input field it goes back into, where it sits in the recorded body].
 */
const CURSORS: [string, string, string, string][] = [
    [
        "bluesky/bluesky-search-posts",
        "bluesky/search-posts",
        "cursor",
        "$.cursor",
    ],
    ["bluesky/bluesky-user-posts", "bluesky/user-posts", "cursor", "$.cursor"],
    [
        "facebook-ad-library/facebook-ad-library-search",
        "facebook-ad-library/search",
        "cursor",
        "$.pagination.next_cursor",
    ],
    [
        "google/google-hotels-search",
        "google-hotels/search",
        "next_page_token",
        "$.pagination.next_page_token",
    ],
    [
        "instagram/instagram-post-comments",
        "instagram/post/comments",
        "max_id",
        "$.next_max_id",
    ],
    [
        "instagram/instagram-user-posts",
        "instagram/user/posts",
        "max_id",
        "$.next_max_id",
    ],
    [
        "instagram/instagram-user-reels",
        "instagram/user/reels",
        "max_id",
        "$.next_max_id",
    ],
    [
        "jobs/indeed-jobs",
        "indeed/jobs",
        "cursor",
        "$.data.pagination.next_cursor",
    ],
    [
        "pinterest/pinterest-search",
        "pinterest/search",
        "bookmark",
        "$.nextBookmark",
    ],
    [
        "reddit/reddit-post-comments",
        "reddit/post/comments",
        "cursor",
        "$.data.more.cursor",
    ],
    [
        "reddit/reddit-search-posts",
        "reddit/search/posts",
        "after",
        "$.data.pagination.next_after",
    ],
    [
        "reddit/reddit-search-subreddits",
        "reddit/search/subreddits",
        "after",
        "$.data.pagination.next_after",
    ],
    [
        "reddit/reddit-subreddit-posts",
        "reddit/subreddit/posts",
        "after",
        "$.data.pagination.next_after",
    ],
    [
        "reddit/reddit-user-posts",
        "reddit/user/posts",
        "after",
        "$.data.pagination.next_after",
    ],
    [
        "telegram/telegram-channel-posts",
        "telegram/channels/{username}/posts",
        "before",
        "$.data.next_before",
    ],
    [
        "tiktok/tiktok-challenge-posts",
        "tiktok/challenges/posts",
        "cursor",
        "$.data.cursor",
    ],
    [
        "tiktok/tiktok-comments-list",
        "tiktok/comments/list",
        "cursor",
        "$.data.cursor",
    ],
    [
        "tiktok/tiktok-feed-search",
        "tiktok/feed/search",
        "cursor",
        "$.data.cursor",
    ],
    [
        "tiktok/tiktok-user-posts",
        "tiktok/user/posts",
        "cursor",
        "$.data.cursor",
    ],
    [
        "tiktok/tiktok-user-search",
        "tiktok/user/search",
        "cursor",
        "$.data.cursor",
    ],
    [
        "x-twitter/x-twitter-user-tweets",
        "x-twitter/user/tweets",
        "cursor",
        "$.cursor",
    ],
    [
        "youtube/youtube-search",
        "youtube/search",
        "continuation",
        "$.pagination.continuationToken",
    ],
];

Deno.test("scrappa input: a cursor the recorded response returned passes the input gate unchanged", async () => {
    for (const [folder, path, field, at] of CURSORS) {
        const id = `scrappa#${path}`;
        const fixture = await loadFixture(
            `${ENDPOINTS}${folder}/fixtures/happy.json`,
        );
        const cursor = getPath(fixture.calls[0].res.body, at);
        assert(
            cursor !== undefined && cursor !== null,
            `${id}: the happy fixture carries a cursor at ${at}`,
        );
        const base = inputFor(id);
        const estimate = await estimateEndpoint(await testSealedUnit(id), {
            ...base,
            queryParams: {
                ...((base.queryParams ?? {}) as Record<string, Json>),
                [field]: cursor,
            },
        });
        assert(Object.keys(estimate.credits).length > 0, id);
    }
});

Deno.test("scrappa#x-twitter/tweet/conversation input: the returned cursor passes the compiled schema unchanged", async () => {
    // Verified live 2026-12-09: the response cursor is 394-410 characters
    // and the vendor answers a free 422 ("must not be greater than 200
    // characters") when it comes back. The mirror sets no length limit, so
    // the engine never refuses the token before the request; the endpoint
    // notes state the vendor's bound.
    const id = "scrappa#x-twitter/tweet/conversation";
    const fixture = await loadFixture(
        `${ENDPOINTS}x-twitter/x-twitter-tweet-conversation/fixtures/happy.json`,
    );
    const cursor = getPath(fixture.calls[0].res.body, "$.cursor");
    assert(typeof cursor === "string" && cursor.length > 200);
    const estimate = await estimateEndpoint(await testSealedUnit(id), {
        queryParams: {
            ...(inputFor(id).queryParams as Record<string, Json>),
            cursor,
        },
    });
    assert(Object.keys(estimate.credits).length > 0, id);
});

// ---------------------------------------------------------------------------
// errors: data, zero usage, the stable digest
// ---------------------------------------------------------------------------

Deno.test("scrappa error: 401 bad key is data, zero usage, digested", async () => {
    const fixture = await loadFixture(
        `${HERE}fixtures/unauthorized.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappa#google/news"),
        input: { queryParams: { q: "coffee" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid API key",
        code: "UNAUTHORIZED",
        raw: { error: "Invalid API key", code: "UNAUTHORIZED", status: 401 },
    });
});

Deno.test("scrappa error: 403 out of credits (not 402) is data, zero usage", async () => {
    const fixture = await loadFixture(
        `${ENDPOINTS}google/google-news/fixtures/synthetic-out-of-credits.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappa#google/news"),
        input: { queryParams: { q: "coffee" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, Json>;
    assertEquals(output.code, "FORBIDDEN");
    assert(String(output.message).includes("ran out of credits"));
});

Deno.test("scrappa error: 422 validation answers its message and keeps the per-parameter errors", async () => {
    const fixture = await loadFixture(
        `${ENDPOINTS}google/flights-one-way/fixtures/validation-error.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("scrappa#flights/one-way"),
        input: {
            queryParams: {
                origin: "BER",
                destination: "LHR",
                departure_date: "2020-01-01",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, Json>;
    assertEquals(output.message, "The request validation failed");
    assertEquals(
        (output.raw as Record<string, Json>).errors,
        { departure_date: ["Departure date must be today or a future date."] },
    );
});

Deno.test("scrappa error: a briefly unavailable upstream (503) is free in both body shapes", async () => {
    const flat = await runEndpoint({
        unit: await testSealedUnit(SIMPLE),
        input: inputFor(SIMPLE),
        mode: "replay",
        fixture: await loadFixture(
            `${ENDPOINTS}google/maps-simple-search/fixtures/upstream-unavailable.json`,
        ),
    });
    assertEquals(flat.httpStatus, 503);
    assertEquals(flat.isProviderError, true);
    assertEquals(flat.usage, { credits: {}, evidence: {} });
    assertEquals(
        (flat.output as Record<string, Json>).message,
        "Google Maps simple search is temporarily unavailable. Please retry.",
    );
    assertEquals(
        (flat.output as Record<string, Json>).code,
        "google_maps_simple_search_upstream_unavailable",
    );

    const nested = await runEndpoint({
        unit: await testSealedUnit("scrappa#taobao/search"),
        input: {
            queryParams: {
                query: "mechanical keyboard",
            },
        },
        mode: "replay",
        fixture: await loadFixture(
            `${ENDPOINTS}marketplaces/taobao-search/fixtures/upstream-unavailable.json`,
        ),
    });
    assertEquals(nested.httpStatus, 503);
    assertEquals(nested.isProviderError, true);
    assertEquals(nested.usage, { credits: {}, evidence: {} });
    assertEquals(
        (nested.output as Record<string, Json>).message,
        "The catalogue is temporarily unavailable. Please retry.",
    );
    assertEquals(
        (nested.output as Record<string, Json>).code,
        "UPSTREAM_UNAVAILABLE",
    );
});
