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
 * Every UnlimitedScrapers endpoint and the folder holding its happy chain.
 * The price is FLAT: $0.0005 per successful call on every endpoint, empty
 * results included, written as a LITERAL (deriving it from provider.ts would
 * make the test a tautology). Source: the vendor's price for this listing, set
 * 2026-12-14 ($0.50 per 1,000 calls; see provider.ts BILLING). A new
 * endpoint must add its row here.
 */
const PRICE = 0.0005;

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
});

Deno.test("unlimitedscrapers: every happy run settles $0.0005 and strips both billing fields", async () => {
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
            { credits: { default: PRICE }, evidence: { CALL: 1 } },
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

Deno.test("unlimitedscrapers: an empty result is a successful call and settles $0.0005 on every endpoint", async () => {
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
            { credits: { default: PRICE }, evidence: { CALL: 1 } },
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
        if (meter === undefined) delete body.credits_used;
        else body.credits_used = meter;
        const result = await runEndpoint({
            unit,
            input: ENDPOINTS[id].input,
            mode: "replay",
            fixture,
        });
        assertEquals(
            result.usage,
            { credits: { default: PRICE }, evidence: { CALL: 1 } },
            String(meter),
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, String(meter));
    }
});

Deno.test("unlimitedscrapers: the pre-run estimate is one call at $0.0005", async () => {
    for (const [id, { input }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const estimate = await estimateEndpoint(unit, input);
        assertEquals(
            estimate,
            { credits: { default: PRICE }, evidence: { CALL: 1 } },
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

Deno.test("unlimitedscrapers: every documented error is data, zero usage, digested by fromError", async () => {
    const id = "unlimitedscrapers#tiktok/profile";
    const unit = await testSealedUnit(id);
    const cases: [number, string, boolean][] = [
        [400, "bad_request", false],
        [401, "invalid_api_key", false],
        [402, "insufficient_credits", false],
        [403, "account_suspended", false],
        [403, "following_hidden", false],
        [403, "followers_hidden", false],
        [404, "not_found", false],
        [403, "endpoint_disabled", false],
        [404, "gone", false],
        [503, "upstream_failed", true],
        [503, "timeout", true],
    ];
    for (const [status, code, retryable] of cases) {
        const fixture = await loadFixture(
            `${HERE}fixtures/synthetic-provider-error.json`,
        );
        // the shared chain binds only the path; bind the happy chain's wire
        // URL (with the input's query string)
        fixture.calls[0].req.url = (await happyFixture(id)).calls[0].req.url;
        const res = fixture.calls[0].res;
        res.status = status;
        res.body = {
            ok: false,
            error: { code, message: `synthetic ${code}`, retryable },
        };
        const result = await runEndpoint({
            unit,
            input: ENDPOINTS[id].input,
            mode: "replay",
            fixture,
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
        assertEquals(
            /empty (page|result)s? costs? 0/i.test(JSON.stringify(doc.meta)),
            false,
            id,
        );
    }
});
