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
 * The socialtap provider suite. All 35 endpoints share one shape (a GET
 * with query parameters, PER_CALL at 1 credit, the provider's meter, the
 * vendor's envelope passed through), so they are tested here, table-driven,
 * rather than in 35 near-identical endpoint files (the litescrape D6 /
 * channel3 vocabulary layout). Every endpoint replays one recorded success;
 * the edge cases (the meter above the base price, a cached answer, an empty
 * page, the vendor's errors) replay their own chains.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/**
 * SocialTap's base price per endpoint in credits (each endpoint's
 * reference page under https://socialtap.dev/docs/reference/, read
 * 2026-12-08): 1 per call, or per page on a list. Literals on purpose:
 * deriving them from each doc's model would make the test a tautology. A
 * new endpoint must state its row here.
 */
const RATE: Record<string, number> = {
    "socialtap#v1/facebook/post": 1,
    "socialtap#v1/facebook/posts": 1,
    "socialtap#v1/facebook/profile": 1,
    "socialtap#v1/facebook/search_ads": 1,
    "socialtap#v1/googlemaps/place": 1,
    "socialtap#v1/googlemaps/place_reviews": 1,
    "socialtap#v1/instagram/comments": 1,
    "socialtap#v1/instagram/post": 1,
    "socialtap#v1/instagram/posts": 1,
    "socialtap#v1/instagram/profile": 1,
    "socialtap#v1/instagram/transcript": 1,
    "socialtap#v1/linkedin/post": 1,
    "socialtap#v1/linkedin/search_ads": 1,
    "socialtap#v1/reddit/comments": 1,
    "socialtap#v1/reddit/post": 1,
    "socialtap#v1/reddit/search_posts": 1,
    "socialtap#v1/reddit/subreddit_posts": 1,
    "socialtap#v1/threads/posts": 1,
    "socialtap#v1/threads/profile": 1,
    "socialtap#v1/tiktok/comments": 1,
    "socialtap#v1/tiktok/post": 1,
    "socialtap#v1/tiktok/posts": 1,
    "socialtap#v1/tiktok/profile": 1,
    "socialtap#v1/tiktok/search_posts": 1,
    "socialtap#v1/tiktok/transcript": 1,
    "socialtap#v1/x/post": 1,
    "socialtap#v1/x/posts": 1,
    "socialtap#v1/x/profile": 1,
    "socialtap#v1/x/search_posts": 1,
    "socialtap#v1/youtube/comments": 1,
    "socialtap#v1/youtube/post": 1,
    "socialtap#v1/youtube/posts": 1,
    "socialtap#v1/youtube/profile": 1,
    "socialtap#v1/youtube/search_posts": 1,
    "socialtap#v1/youtube/transcript": 1,
};

/** The endpoints that can cost more than their base price, and why: the
 *  meter (`meta.credits_charged`) settles them. */
const VARIABLE = [
    "socialtap#v1/instagram/transcript", // speech-to-text
    "socialtap#v1/tiktok/transcript", // speech-to-text
    "socialtap#v1/x/search_posts", // fill=true
    "socialtap#v1/youtube/posts", // fill=true
    "socialtap#v1/youtube/transcript", // speech-to-text
];

const CATEGORY: Record<string, string> = {
    facebook: "facebook",
    googlemaps: "maps",
    instagram: "instagram",
    linkedin: "linkedin",
    reddit: "reddit",
    threads: "threads",
    tiktok: "tiktok",
    x: "twitter",
    youtube: "youtube",
};

/** One recorded success per endpoint: the input replays the exact wire URL
 *  the fixture was recorded at. */
const HAPPY: Record<string, { input: RunInput; fixture: string }> = {
    "socialtap#v1/facebook/post": {
        input: {
            queryParams: {
                url: "https://www.facebook.com/reel/4075684206061398/",
            },
        },
        fixture: "facebook-post",
    },
    "socialtap#v1/facebook/posts": {
        input: { queryParams: { handle: "NASA", limit: 2 } },
        fixture: "facebook-posts",
    },
    "socialtap#v1/facebook/profile": {
        input: { queryParams: { handle: "NASA" } },
        fixture: "facebook-profile",
    },
    "socialtap#v1/facebook/search_ads": {
        input: { queryParams: { query: "coffee", country: "US", limit: 2 } },
        fixture: "facebook-search-ads",
    },
    "socialtap#v1/googlemaps/place": {
        input: { queryParams: { url: "ChIJV7QQ6kdZwokRax4615zpSGU" } },
        fixture: "googlemaps-place",
    },
    "socialtap#v1/googlemaps/place_reviews": {
        input: {
            queryParams: {
                url: "https://maps.google.com/?cid=3545819340560108778",
                limit: 2,
            },
        },
        fixture: "googlemaps-place-reviews",
    },
    "socialtap#v1/instagram/comments": {
        input: {
            queryParams: {
                url: "https://www.instagram.com/p/DeuOR-CjKE9/",
                limit: 2,
            },
        },
        fixture: "instagram-comments",
    },
    "socialtap#v1/instagram/post": {
        input: {
            queryParams: { url: "https://www.instagram.com/reel/De1S3KpCXf0/" },
        },
        fixture: "instagram-post",
    },
    "socialtap#v1/instagram/posts": {
        input: { queryParams: { handle: "nasa", limit: 2 } },
        fixture: "instagram-posts",
    },
    "socialtap#v1/instagram/profile": {
        input: { queryParams: { handle: "natgeo" } },
        fixture: "instagram-profile",
    },
    "socialtap#v1/instagram/transcript": {
        input: {
            queryParams: { url: "https://www.instagram.com/reel/De1S3KpCXf0/" },
        },
        fixture: "instagram-transcript",
    },
    "socialtap#v1/linkedin/post": {
        input: {
            queryParams: {
                url: "https://www.linkedin.com/feed/update/urn:li:activity:7522801130767224832/",
            },
        },
        fixture: "linkedin-post",
    },
    "socialtap#v1/linkedin/search_ads": {
        input: { queryParams: { query: "hiring", limit: 2 } },
        fixture: "linkedin-search-ads",
    },
    "socialtap#v1/reddit/comments": {
        input: {
            queryParams: {
                url: "https://www.reddit.com/r/IAmA/comments/z1c9z/i_am_barack_obama_president_of_the_united_states/",
                limit: 2,
            },
        },
        fixture: "reddit-comments",
    },
    "socialtap#v1/reddit/post": {
        input: {
            queryParams: {
                url: "https://www.reddit.com/r/IAmA/comments/z1c9z/i_am_barack_obama_president_of_the_united_states/",
            },
        },
        fixture: "reddit-post",
    },
    "socialtap#v1/reddit/search_posts": {
        input: { queryParams: { query: "golang", sort: "popular", limit: 2 } },
        fixture: "reddit-search-posts",
    },
    "socialtap#v1/reddit/subreddit_posts": {
        input: {
            queryParams: {
                url: "https://www.reddit.com/r/golang/",
                sort: "newest",
                limit: 2,
            },
        },
        fixture: "reddit-subreddit-posts",
    },
    "socialtap#v1/threads/posts": {
        input: { queryParams: { handle: "zuck", limit: 2 } },
        fixture: "threads-posts",
    },
    "socialtap#v1/threads/profile": {
        input: { queryParams: { handle: "https://www.threads.com/@zuck" } },
        fixture: "threads-profile",
    },
    "socialtap#v1/tiktok/comments": {
        input: {
            queryParams: {
                url: "https://www.tiktok.com/@scout2015/video/6718335390845095173",
                limit: 2,
            },
        },
        fixture: "tiktok-comments",
    },
    "socialtap#v1/tiktok/post": {
        input: {
            queryParams: {
                url: "https://www.tiktok.com/@scout2015/video/6718335390845095173",
            },
        },
        fixture: "tiktok-post",
    },
    "socialtap#v1/tiktok/posts": {
        input: { queryParams: { handle: "nasa", limit: 2 } },
        fixture: "tiktok-posts",
    },
    "socialtap#v1/tiktok/profile": {
        input: { queryParams: { handle: "nasa" } },
        fixture: "tiktok-profile",
    },
    "socialtap#v1/tiktok/search_posts": {
        input: { queryParams: { query: "cooking", limit: 2 } },
        fixture: "tiktok-search-posts",
    },
    "socialtap#v1/tiktok/transcript": {
        input: {
            queryParams: {
                url: "https://www.tiktok.com/@hankgreen1/video/7047596209028074758",
            },
        },
        fixture: "tiktok-transcript",
    },
    "socialtap#v1/x/post": {
        input: {
            queryParams: {
                url: "https://x.com/NASA/status/2117633046002225363",
            },
        },
        fixture: "x-post",
    },
    "socialtap#v1/x/posts": {
        input: { queryParams: { handle: "NASA", limit: 2 } },
        fixture: "x-posts",
    },
    "socialtap#v1/x/profile": {
        input: { queryParams: { handle: "NASA" } },
        fixture: "x-profile",
    },
    "socialtap#v1/x/search_posts": {
        input: { queryParams: { query: "coffee roaster", limit: 2 } },
        fixture: "x-search-posts",
    },
    "socialtap#v1/youtube/comments": {
        input: {
            queryParams: {
                url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
                limit: 2,
            },
        },
        fixture: "youtube-comments",
    },
    "socialtap#v1/youtube/post": {
        input: {
            queryParams: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
        },
        fixture: "youtube-post",
    },
    "socialtap#v1/youtube/posts": {
        input: { queryParams: { handle: "@NASA", limit: 2 } },
        fixture: "youtube-posts",
    },
    "socialtap#v1/youtube/profile": {
        input: { queryParams: { handle: "@NASA" } },
        fixture: "youtube-profile",
    },
    "socialtap#v1/youtube/search_posts": {
        input: { queryParams: { query: "marathon training", limit: 2 } },
        fixture: "youtube-search-posts",
    },
    "socialtap#v1/youtube/transcript": {
        input: {
            queryParams: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
        },
        fixture: "youtube-transcript",
    },
};

/** Each recorded success body, by id. */
const HAPPY_BODIES = new Map<string, Json>();
for (const [id, { fixture }] of Object.entries(HAPPY)) {
    HAPPY_BODIES.set(
        id,
        (await loadFixture(`${FIXTURES}${fixture}.json`)).calls[0].res
            .body as Json,
    );
}

const ANALYSIS_PARAMS = ["analysis", "about", "brand", "labels", "criteria"];
const COMMON_PARAMS = ["max_age", "max_credits", "fields"];
const LIST_PARAMS = ["limit", "cursor", "where"];

const socialtapIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("socialtap#"))
        .sort();

/** The recorded body as the caller must receive it: the meter and the
 *  operating account's balance leave `meta`, nothing else changes. */
const withoutMeter = (body: Json): Json => {
    const { meta, ...rest } = body as Record<string, Json>;
    const {
        credits_charged: _charged,
        credits_remaining: _remaining,
        ...kept
    } = meta as Record<string, Json>;
    return { ...rest, meta: kept };
};

const chargedIn = (body: Json): number =>
    ((body as Record<string, Json>).meta as Record<string, Json>)
        .credits_charged as number;

const replay = async (id: string, input: RunInput, fixture: string) => {
    const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture: loaded,
    });
    return { result, body: loaded.calls[0].res.body as Json };
};

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        `${id} ${JSON.stringify(input)}`,
    );

const BASE = { credits: { default: 1 }, evidence: { CALL: 1 } };
const ZERO = { credits: {}, evidence: {} };

// ---------------------------------------------------------------------------
// the catalog
// ---------------------------------------------------------------------------

Deno.test("socialtap docs: the ids are exactly the rate table, and each has a recorded success", async () => {
    const ids = await socialtapIds();
    assertEquals(ids.length, 35);
    assertEquals(ids, Object.keys(RATE).sort());
    assertEquals(ids, Object.keys(HAPPY).sort());
});

Deno.test("socialtap docs: one host, one header, a GET per native path, PER_CALL at the base price", async () => {
    const bundle = await testBundle();
    for (const id of await socialtapIds()) {
        const doc = bundle.endpoints[id];
        const path = id.split("#")[1];
        const [, platform, name] = path.split("/");
        assertEquals(doc.request.method, "GET", id);
        assertEquals(doc.request.url, `https://socialtap.dev/${path}`, id);
        assertEquals(doc.endpoint, `/${path}`, id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["x-api-key"], id);
        assertEquals(doc.request.headers, undefined, id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
        assertEquals(doc.output.fromError, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.usage.model, {
            kind: "PER_CALL",
            consumes: { credit: "default", amount: RATE[id] },
        }, id);
        assertEquals(doc.usage.credits, {
            default: { label: "SocialTap credits" },
        }, id);
        assertEquals(
            doc.timeouts,
            name === "transcript"
                ? { requestMs: 300_000, runMs: 300_000 }
                : { requestMs: 60_000, runMs: 60_000 },
            id,
        );
        assertEquals(doc.meta.categories, [CATEGORY[platform]], id);
        assertEquals(
            doc.meta.docsUrl,
            `https://socialtap.dev/docs/reference/${platform}/${
                name.replaceAll("_", "-")
            }/`,
            id,
        );
    }
});

Deno.test("socialtap fns: one header, one meter, synthesized quantities", async () => {
    const bundle = await testBundle();
    const ids = await socialtapIds();
    const keys = (pick: (id: string) => string | undefined) =>
        new Set(ids.map(pick));
    assertEquals(
        keys((id) => bundle.endpoints[id].auth.inject.$fn.key).size,
        1,
    );
    const consolidate = keys((id) =>
        bundle.endpoints[id].usage.consolidate?.$fn.key
    );
    assertEquals(consolidate.size, 1);
    const [key] = [...consolidate];
    assert(key !== undefined);
    assertEquals(
        bundle.fnTable[key].provenance,
        "connectors/socialtap/provider.ts#usage.consolidate",
    );
    for (const id of ids) {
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

Deno.test("socialtap meta: the provider notes ride every doc, each doc says what it costs beyond the base price", async () => {
    const bundle = await testBundle();
    for (const id of await socialtapIds()) {
        const meta = bundle.endpoints[id].meta;
        const notes = (meta.notes ?? []).join(" ");
        assert(notes.includes("Failed requests are not charged"), id);
        assert(notes.includes("`error.details.retry_after`"), id);
        assert(notes.includes("null means unknown"), id);
        assert(notes.includes("`page.next_cursor`"), id);
        assertEquals(
            notes.includes("max_credits caps the charge"),
            VARIABLE.includes(id),
            id,
        );
        // cross-references name ids of this connector, never another
        // vendor surface
        for (
            const ref
                of `${meta.description} ${notes}`.match(/socialtap#[^ ,.]+/g) ??
                    []
        ) {
            assert(ref in RATE, `${id}: ${ref}`);
        }
        assertEquals(/ API\b/.test(`${meta.description} ${notes}`), false, id);
    }
});

Deno.test("socialtap schemas: strict mirrors, every field described, nothing defaulted, no analysis add-ons", async () => {
    const bundle = await testBundle();
    for (const id of await socialtapIds()) {
        const schema = bundle.endpoints[id].input.schema;
        assertEquals(Object.keys(schema), ["queryParams"], id);
        const query = schema.queryParams as {
            properties: Record<string, Record<string, Json>>;
            additionalProperties: boolean;
        };
        assertEquals(query.additionalProperties, false, id);
        const names = Object.keys(query.properties);
        for (const [name, prop] of Object.entries(query.properties)) {
            assert(typeof prop.description === "string", `${id} ${name}`);
            assertEquals("default" in prop, false, `${id} ${name}`);
        }
        for (const name of COMMON_PARAMS) assert(names.includes(name), id);
        for (const name of ANALYSIS_PARAMS) {
            assertEquals(names.includes(name), false, `${id} ${name}`);
        }
        const isList = Array.isArray(
            (HAPPY_BODIES.get(id) as Record<string, Json>).data,
        );
        for (const name of LIST_PARAMS) {
            assertEquals(names.includes(name), isList, `${id} ${name}`);
        }
    }
});

// ---------------------------------------------------------------------------
// replay
// ---------------------------------------------------------------------------

Deno.test("socialtap replay: every endpoint settles at the vendor's meter and passes the envelope through", async () => {
    for (const [id, { input, fixture }] of Object.entries(HAPPY)) {
        const { result, body } = await replay(id, input, fixture);
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        const charged = chargedIn(body);
        assert(charged >= 1, id);
        assertEquals(result.usage, {
            credits: { default: charged },
            evidence: { CALL: 1 },
            ...(charged === RATE[id]
                ? {}
                : { mismatch: { derived: { default: RATE[id] } } }),
        }, id);
        assertEquals(result.output, withoutMeter(body), id);
        assertEquals(
            await estimateEndpoint(await testSealedUnit(id), input),
            BASE,
            id,
        );
    }
});

Deno.test("socialtap replay: speech-to-text costs more than the base price, and the meter wins", async () => {
    const id = "socialtap#v1/instagram/transcript";
    const { result, body } = await replay(
        id,
        HAPPY[id].input,
        HAPPY[id].fixture,
    );
    const meta = (body as Record<string, Json>).meta as Record<string, Json>;
    assertEquals(meta.source, "asr");
    assertEquals(meta.credits_charged, 4);
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { CALL: 1 },
        mismatch: { derived: { default: 1 } },
    });
});

Deno.test("socialtap replay: a cached answer reports 0 and settles at the base price", async () => {
    const id = "socialtap#v1/youtube/profile";
    const { result, body } = await replay(
        id,
        { queryParams: { handle: "@NASA", max_age: 86400 } },
        "youtube-profile-cached",
    );
    const meta = (body as Record<string, Json>).meta as Record<string, Json>;
    assertEquals([meta.is_cached, meta.credits_charged], [true, 0]);
    // zero claims prune (design D27), so the derived fold settles
    assertEquals(result.usage, BASE);
    assertEquals(result.output, withoutMeter(body));
});

Deno.test("socialtap replay: an empty page with has_more true is a charged page, not the end", async () => {
    const id = "socialtap#v1/reddit/subreddit_posts";
    const { result, body } = await replay(id, {
        queryParams: {
            url: "https://www.reddit.com/r/golang/",
            sort: "popular",
            since: "2026-11-01",
            limit: 2,
        },
    }, "reddit-subreddit-posts-empty-page");
    assertEquals(result.usage, BASE);
    const output = result.output as Record<string, Json>;
    assertEquals(output.data, []);
    assertEquals((output.page as Record<string, Json>).has_more, true);
    assertEquals(result.output, withoutMeter(body));
});

Deno.test("socialtap replay: vendor errors are zero-billed data, the body untouched", async () => {
    for (
        const [id, input, fixture, status, code] of [
            [
                "socialtap#v1/tiktok/profile",
                { handle: "no_such_user_0x9q7z" },
                "not-found",
                404,
                "not_found",
            ],
            [
                "socialtap#v1/youtube/post",
                { url: "https://example.com/watch" },
                "invalid-input",
                400,
                "invalid_input",
            ],
            [
                "socialtap#v1/tiktok/profile",
                { handle: "nasa" },
                "synthetic-rate-limited",
                429,
                "rate_limited",
            ],
        ] as const
    ) {
        const { result, body } = await replay(
            id,
            { queryParams: input },
            fixture,
        );
        assertEquals(result.httpStatus, status, fixture);
        assertEquals(result.isProviderError, true, fixture);
        assertEquals(result.usage, ZERO, fixture);
        assertEquals(result.output, body, fixture);
        const error = (body as Record<string, Json>).error as Record<
            string,
            Json
        >;
        assertEquals([error.code, error.charged], [code, false], fixture);
    }
});

// ---------------------------------------------------------------------------
// schema gates
// ---------------------------------------------------------------------------

Deno.test("socialtap schemas: gates with passing near twins", async () => {
    const posts = "socialtap#v1/tiktok/posts";
    await rejects(posts, { queryParams: {} });
    await rejects(posts, { queryParams: { username: "nasa" } });
    await rejects(posts, { queryParams: { handle: "nasa", limit: 16 } });
    await rejects(posts, { queryParams: { handle: "nasa", limit: 0 } });
    await rejects(posts, { queryParams: { handle: "nasa", max_credits: 0 } });
    await rejects(posts, { queryParams: { handle: "nasa", max_age: -1 } });
    await rejects(posts, {
        queryParams: { handle: "nasa", analysis: "sentiment" },
    });
    await rejects(posts, { queryParams: { handle: "x".repeat(2049) } });
    await rejects(posts, { body: { handle: "nasa" } });
    assertEquals(
        await estimateEndpoint(await testSealedUnit(posts), {
            queryParams: {
                handle: "x".repeat(2048),
                since: "2026-10-01",
                until: "2026-10-08",
                limit: 15,
                cursor: "c1.next",
                where: "metrics.like_count>=1000",
                max_age: 0,
                max_credits: 1,
                fields: "id,text",
            },
        }),
        BASE,
    );
    // a single read takes no paging
    await rejects("socialtap#v1/tiktok/profile", {
        queryParams: { handle: "nasa", cursor: "c1.next" },
    });
    // fill is the vendor's "true" | "false" string, as it travels
    const search = "socialtap#v1/x/search_posts";
    await rejects(search, { queryParams: { query: "coffee", fill: true } });
    assertEquals(
        await estimateEndpoint(await testSealedUnit(search), {
            queryParams: { query: "coffee", fill: "true", limit: 50 },
        }),
        BASE,
    );
    await rejects("socialtap#v1/youtube/transcript", {
        queryParams: { url: "dQw4w9WgXcQ", transcribe_audio: "yes" },
    });
});

// ---------------------------------------------------------------------------
// live
// ---------------------------------------------------------------------------

for (const [id, { input }] of Object.entries(HAPPY)) {
    Deno.test({
        name: `${id} live (gated on SOCIALTAP_CREDENTIALS_API_KEY)`,
        ignore: liveSkip("socialtap"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            const credits = result.usage.credits.default;
            assert(credits !== undefined && credits >= RATE[id], id);
            if (!VARIABLE.includes(id)) assertEquals(credits, RATE[id], id);
            const output = result.output as Record<string, Json>;
            assert("data" in output, id);
            const meta = output.meta as Record<string, Json>;
            assertEquals(meta.platform, id.split("/")[1], id);
            assertEquals("credits_charged" in meta, false, id);
            assertEquals("credits_remaining" in meta, false, id);
        },
    });
}
