import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * US dollars per completed call, written as LITERALS (deriving them from the
 * defs would make the test a tautology). Source: "USD rates for v1 and v2" in
 * https://unlimitedscrapers.com/docs.md, read 2026-12-30. A new endpoint must
 * add its row here.
 */
const PRICE: Record<string, number> = {
    "unlimitedscrapers#tiktok/comment-replies": 0.000135,
    "unlimitedscrapers#tiktok/comments": 0.000395,
    "unlimitedscrapers#tiktok/followers": 0.000135,
    "unlimitedscrapers#tiktok/following": 0.000135,
    "unlimitedscrapers#tiktok/hashtag": 0.0005,
    "unlimitedscrapers#tiktok/hashtags": 0.000725,
    "unlimitedscrapers#tiktok/profile": 0.000135,
    "unlimitedscrapers#tiktok/profile-videos": 0.000135,
    "unlimitedscrapers#tiktok/search-hashtag": 0.000135,
    "unlimitedscrapers#tiktok/search-keyword": 0.00027,
    "unlimitedscrapers#tiktok/search-suggestions": 0.000135,
    "unlimitedscrapers#tiktok/search-users": 0.0005,
    "unlimitedscrapers#tiktok/song": 0.000135,
    "unlimitedscrapers#tiktok/song-videos": 0.000135,
    "unlimitedscrapers#tiktok/video": 0.000135,
};

/** Monid endpoint id → the vendor's wire path (ids are Monid's catalog
 *  names, declared with `endpoint`; the request path stays the vendor's). */
const VENDOR_PATH: Record<string, string> = {
    "unlimitedscrapers#tiktok/comment-replies": "/tiktok/video/comment/replies",
    "unlimitedscrapers#tiktok/comments": "/tiktok/video/comments",
    "unlimitedscrapers#tiktok/followers": "/tiktok/user/followers",
    "unlimitedscrapers#tiktok/following": "/tiktok/user/following",
    "unlimitedscrapers#tiktok/hashtag": "/tiktok/hashtag",
    "unlimitedscrapers#tiktok/hashtags": "/tiktok/hashtag/search",
    "unlimitedscrapers#tiktok/profile": "/tiktok/user/profile",
    "unlimitedscrapers#tiktok/profile-videos": "/tiktok/user/posts",
    "unlimitedscrapers#tiktok/search-hashtag": "/tiktok/hashtag/videos",
    "unlimitedscrapers#tiktok/search-keyword": "/tiktok/search/videos",
    "unlimitedscrapers#tiktok/search-suggestions": "/tiktok/search/suggestions",
    "unlimitedscrapers#tiktok/search-users": "/tiktok/search/users",
    "unlimitedscrapers#tiktok/song": "/tiktok/music",
    "unlimitedscrapers#tiktok/song-videos": "/tiktok/music/videos",
    "unlimitedscrapers#tiktok/video": "/tiktok/video",
};

const ENDPOINTS: Record<
    string,
    { folder: string; input: RunInput }
> = {
    "unlimitedscrapers#tiktok/profile-videos": {
        folder: "user-posts",
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/profile": {
        folder: "user-profile",
        input: { queryParams: { username: "tiktok" } },
    },
    "unlimitedscrapers#tiktok/followers": {
        folder: "user-followers",
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/following": {
        folder: "user-following",
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/video": {
        folder: "video",
        input: { queryParams: { video_id: "7300000000000000001" } },
    },
    "unlimitedscrapers#tiktok/comments": {
        folder: "video-comments",
        input: { queryParams: { video_id: "7300000000000000001", count: 2 } },
    },
    "unlimitedscrapers#tiktok/comment-replies": {
        folder: "video-comment-replies",
        input: {
            queryParams: {
                video_id: "7300000000000000001",
                comment_id: "7400000000000000001",
                count: 2,
            },
        },
    },
    "unlimitedscrapers#tiktok/song": {
        folder: "music",
        input: { queryParams: { music_id: "7200000000000000001" } },
    },
    "unlimitedscrapers#tiktok/song-videos": {
        folder: "music-videos",
        input: { queryParams: { music_id: "7200000000000000001" } },
    },
    "unlimitedscrapers#tiktok/search-keyword": {
        folder: "search-videos",
        input: {
            queryParams: { query: "pasta recipe", sort_by: "most-liked" },
        },
    },
    "unlimitedscrapers#tiktok/search-users": {
        folder: "search-users",
        input: { queryParams: { query: "example creator" } },
    },
    "unlimitedscrapers#tiktok/search-suggestions": {
        folder: "search-suggestions",
        input: { queryParams: { query: "pasta" } },
    },
    "unlimitedscrapers#tiktok/hashtags": {
        folder: "hashtag-search",
        input: { queryParams: { query: "pasta", count: 2 } },
    },
    "unlimitedscrapers#tiktok/hashtag": {
        folder: "hashtag",
        input: { queryParams: { hashtag: "pasta" } },
    },
    "unlimitedscrapers#tiktok/search-hashtag": {
        folder: "hashtag-videos",
        input: { queryParams: { hashtag: "pasta", count: 2 } },
    },
};

const happyFixture = (id: string) =>
    loadFixture(
        `${HERE}endpoints/${
            ENDPOINTS[id].folder
        }/fixtures/synthetic-happy.json`,
    );

const ids = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("unlimitedscrapers#"))
        .sort();
};

Deno.test("unlimitedscrapers: the table covers exactly the 15 compiled endpoints", async () => {
    const compiled = await ids();
    assertEquals(compiled.length, 15);
    assertEquals(compiled, Object.keys(ENDPOINTS).sort());
    assertEquals(compiled, Object.keys(PRICE).sort());
});

Deno.test("unlimitedscrapers: every happy run settles its price and strips the billing fields", async () => {
    for (const [id, { input }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(
            result.usage,
            { credits: { default: PRICE[id] }, evidence: { CALL: 1 } },
            id,
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, id);
        assertEquals("credits_remaining" in output, false, id);
        assertEquals(output.ok, true, id);
        const body = fixture.calls[0].res.body as Record<string, Json>;
        assertEquals(output.data, body.data, id);
    }
});

Deno.test("unlimitedscrapers: an empty result is a completed call and settles the price on every endpoint", async () => {
    for (const [id, { input }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        const body = fixture.calls[0].res.body as Record<string, Json>;
        body.data = Array.isArray(body.data) ? [] : null;
        body.has_more = false;
        body.cursor = null;
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(
            result.usage,
            { credits: { default: PRICE[id] }, evidence: { CALL: 1 } },
            id,
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, id);
    }
});

Deno.test("unlimitedscrapers: the vendor meter never moves the price — stripped, not claimed", async () => {
    const id = "unlimitedscrapers#tiktok/video";
    for (const meter of [0, 9, undefined]) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        const body = fixture.calls[0].res.body as Record<string, Json>;
        if (meter === undefined) {
            delete body.credits_used;
        } else {
            body.credits_used = meter;
            body.cost_usd = meter;
        }
        const result = await runEndpoint({
            unit,
            input: ENDPOINTS[id].input,
            mode: "replay",
            fixture,
        });
        assertEquals(
            result.usage,
            { credits: { default: PRICE[id] }, evidence: { CALL: 1 } },
            String(meter),
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, String(meter));
        assertEquals("cost_usd" in output, false, String(meter));
    }
});

Deno.test("unlimitedscrapers: the pre-run estimate is one call at the price", async () => {
    for (const [id, { input }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const estimate = await estimateEndpoint(unit, input);
        assertEquals(
            estimate,
            { credits: { default: PRICE[id] }, evidence: { CALL: 1 } },
            id,
        );
    }
});

Deno.test("unlimitedscrapers: every endpoint takes raw and fields (full|clean) and rejects any other fields", async () => {
    for (const [id, { input }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        const base = input.queryParams as Record<string, Json>;
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: { ...base, fields: "small" } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            id,
        );
        for (
            const extra of [
                { fields: "full" },
                { fields: "clean" },
                { raw: true },
            ] as Record<string, Json>[]
        ) {
            await assertInputAccepted({
                unit,
                input: { queryParams: { ...base, ...extra } },
                mode: "replay",
                fixture,
            });
        }
    }
});

/** Replay one error answer on the profile endpoint: the shared error chain
 *  rebound to the happy chain's wire URL, with this status and body. */
const runError = async (status: number, body?: Json) => {
    const id = "unlimitedscrapers#tiktok/profile";
    const fixture = await loadFixture(
        `${HERE}fixtures/synthetic-provider-error.json`,
    );
    // the shared chain binds only the path; bind the happy chain's wire
    // URL (with the input's query string)
    fixture.calls[0].req.url = (await happyFixture(id)).calls[0].req.url;
    fixture.calls[0].res.status = status;
    if (body !== undefined) fixture.calls[0].res.body = body;
    return runEndpoint({
        unit: await testSealedUnit(id),
        input: ENDPOINTS[id].input,
        mode: "replay",
        fixture,
    });
};

/** What a caller sees for an error about the operator's own vendor
 *  account (the body Monid's hosted adaptor answers). */
const NEUTRAL = {
    code: "provider_unavailable",
    message: "Service temporarily unavailable. Retry later.",
};

Deno.test("unlimitedscrapers: an error about the call or its target is data, free, in the vendor's words", async () => {
    const cases: [number, string, boolean][] = [
        [400, "bad_request", false],
        [403, "following_hidden", false],
        [403, "followers_hidden", false],
        [404, "not_found", false],
        [404, "gone", false],
        [503, "upstream_failed", true],
        [503, "timeout", true],
    ];
    for (const [status, code, retryable] of cases) {
        const result = await runError(status, {
            ok: false,
            error: { code, message: `synthetic ${code}`, retryable },
        });
        assertEquals(result.httpStatus, status, code);
        assertEquals(result.isProviderError, true, code);
        assertEquals(result.usage, { credits: {}, evidence: {} }, code);
        assertEquals(result.output, {
            message: `synthetic ${code}`,
            code,
            retryable,
        }, code);
    }
});

Deno.test("unlimitedscrapers: an error about the operator's vendor account is neutral, free, status kept", async () => {
    const cases: [number, Json][] = [
        [401, { ok: false, error: { code: "invalid_api_key" } }],
        [403, { ok: false, error: { code: "account_suspended" } }],
        [403, { ok: false, error: { code: "endpoint_disabled" } }],
        [403, { ok: false, error: { code: "forbidden" } }],
        // llms.txt only: the vendor's own key service is down
        [503, { ok: false, error: { code: "auth_unavailable" } }],
        // fail closed: a code the vendor does not document
        [500, { ok: false, error: { code: "some_new_code", message: "x" } }],
        // fail closed: a body without a code
        [502, { ok: false }],
    ];
    for (const [status, body] of cases) {
        const result = await runError(status, body);
        const label = JSON.stringify(body);
        assertEquals(result.httpStatus, status, label);
        assertEquals(result.isProviderError, true, label);
        assertEquals(result.usage, { credits: {}, evidence: {} }, label);
        assertEquals(result.output, NEUTRAL, label);
    }
    // the shared chain as recorded: 402 insufficient_credits whose message
    // links the operator's billing page — none of it reaches the caller
    const result = await runError(402);
    assertEquals(result.httpStatus, 402);
    assertEquals(result.output, NEUTRAL);
});

Deno.test("unlimitedscrapers: vendor paths in an error message become endpoint names", async () => {
    const cases: [string, string][] = [
        [
            // the vendor's own words, drill 2026-12-15
            'no TikTok hashtag named exactly "x"; find the right one with ' +
            "/v1/tiktok/hashtag/search?query=x and pass its id as ch_id",
            'no TikTok hashtag named exactly "x"; find the right one with ' +
            "/tiktok/hashtags?query=x and pass its id as ch_id",
        ],
        [
            "try /v2/tiktok/user/posts or /v2/tiktok/music/videos",
            "try /tiktok/profile-videos or /tiktok/song-videos",
        ],
        // a versioned path that names no endpoint only loses its prefix
        [
            "see /v2/tiktok/usage and /v1/account",
            "see /tiktok/usage and /account",
        ],
    ];
    for (const [vendor, caller] of cases) {
        const result = await runError(404, {
            ok: false,
            error: { code: "not_found", message: vendor, retryable: false },
        });
        assertEquals(result.output, {
            message: caller,
            code: "not_found",
            retryable: false,
        }, vendor);
    }
});

Deno.test("unlimitedscrapers: round-2 input gates (sound URL, search page size, sec_user_id, query length)", async () => {
    const SOUND_URL =
        "https://www.tiktok.com/music/original-sound-7200000000000000001";
    const SEC_UID = "MS4wLjABAAAA" + "x".repeat(64);
    const QUERY_IDS = [
        "unlimitedscrapers#tiktok/search-keyword",
        "unlimitedscrapers#tiktok/search-users",
        "unlimitedscrapers#tiktok/search-suggestions",
        "unlimitedscrapers#tiktok/hashtags",
    ];
    const USER_IDS = [
        "unlimitedscrapers#tiktok/profile",
        "unlimitedscrapers#tiktok/profile-videos",
        "unlimitedscrapers#tiktok/followers",
        "unlimitedscrapers#tiktok/following",
    ];
    const gates: [string, Record<string, Json>[], Record<string, Json>[]][] = [
        ...[
            "unlimitedscrapers#tiktok/song",
            "unlimitedscrapers#tiktok/song-videos",
        ].map((
            id,
        ): [string, Record<string, Json>[], Record<string, Json>[]] => [
            id,
            [{ music_id: "abc" }, { music_id: "https://example.com/music/1" }],
            [{ music_id: SOUND_URL }, { music_id: "7200000000000000001" }],
        ]),
        [
            "unlimitedscrapers#tiktok/search-keyword",
            [{ query: "pasta", count: 51 }, { query: "pasta", count: 0 }],
            [{ query: "pasta", count: 50 }, { query: "pasta", count: 1 }],
        ],
        ...USER_IDS.map((
            id,
        ): [string, Record<string, Json>[], Record<string, Json>[]] => [
            id,
            [
                { username: "tiktok", sec_user_id: "" },
                { username: "tiktok", sec_user_id: "x".repeat(257) },
            ],
            [{ username: "tiktok", sec_user_id: SEC_UID }],
        ]),
        // the gate counts characters; the vendor's cap is 200 UTF-8
        // bytes, so 100 Chinese characters (300 bytes) pass here and
        // the vendor answers a free 400
        ...QUERY_IDS.map((
            id,
        ): [string, Record<string, Json>[], Record<string, Json>[]] => [
            id,
            [{ query: "q".repeat(201) }],
            [{ query: "q".repeat(200) }, { query: "中".repeat(100) }],
        ]),
    ];
    for (const [id, rejected, accepted] of gates) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        for (const queryParams of rejected) {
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
                `${id} ${JSON.stringify(queryParams).slice(0, 80)}`,
            );
        }
        for (const queryParams of accepted) {
            await assertInputAccepted({
                unit,
                input: { queryParams },
                mode: "replay",
                fixture,
            });
        }
    }
    // the copy states the byte cap wherever a query is taken
    const bundle = await testBundle();
    for (const id of QUERY_IDS) {
        const doc = JSON.stringify(bundle.endpoints[id]);
        assertEquals(doc.includes("up to 200 bytes"), true, id);
        assertEquals(doc.includes("200 characters"), false, id);
    }
});

Deno.test("unlimitedscrapers: one origin (/v2), one set of usage fns across all 15; no price in the copy", async () => {
    const bundle = await testBundle();
    const first = bundle.endpoints["unlimitedscrapers#tiktok/profile"];
    const origin = first.request.url.slice(
        0,
        first.request.url.indexOf("/tiktok/"),
    );
    for (const id of Object.keys(ENDPOINTS)) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.evidence?.$fn.key,
            first.usage.evidence?.$fn.key,
            id,
        );
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assertEquals(doc.meta.categories, ["tiktok"], id);
        assertEquals(origin, "https://api.unlimitedscrapers.com/v2", id);
        assertEquals(doc.timeouts, { requestMs: 30_000, runMs: 40_000 }, id);
        assertEquals(doc.request.headers?.Accept, "application/json", id);
        assertEquals(
            doc.request.url,
            origin + VENDOR_PATH[id],
            id,
        );
        assertEquals(/\$\d/.test(JSON.stringify(doc.meta)), false, id);
        // a target that is missing or hidden is a billed 200, never a free
        // 404 or 403
        assertEquals(/\b40[34]\b/.test(JSON.stringify(doc)), false, id);
        assertEquals(
            /empty (page|result)s? costs? 0/i.test(JSON.stringify(doc.meta)),
            false,
            id,
        );
    }
});
