import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Every UnlimitedScrapers endpoint and the folder holding its happy chain.
 * `credits` is the Monid card — credits of $0.0001 per call that returns
 * data, 2-9 by endpoint — written as LITERALS (deriving them from the docs
 * would make the test a tautology). Source: the vendor's Monid-only rate
 * card, set 2026-12-09 (no public page; see provider.ts BILLING), checked
 * live against `credits_used` on 2026-12-09. A new endpoint must add its
 * row here.
 */
const ENDPOINTS: Record<
    string,
    { folder: string; credits: number; input: RunInput }
> = {
    "unlimitedscrapers#tiktok/user/posts": {
        folder: "user-posts",
        credits: 4,
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/user/profile": {
        folder: "user-profile",
        credits: 2,
        input: { queryParams: { username: "tiktok" } },
    },
    "unlimitedscrapers#tiktok/user/followers": {
        folder: "user-followers",
        credits: 5,
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/user/following": {
        folder: "user-following",
        credits: 5,
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/video": {
        folder: "video",
        credits: 5,
        input: { queryParams: { video_id: "7300000000000000001" } },
    },
    "unlimitedscrapers#tiktok/video/comments": {
        folder: "video-comments",
        credits: 4,
        input: { queryParams: { video_id: "7300000000000000001", count: 2 } },
    },
    "unlimitedscrapers#tiktok/video/comment/replies": {
        folder: "video-comment-replies",
        credits: 5,
        input: {
            queryParams: {
                video_id: "7300000000000000001",
                comment_id: "7400000000000000001",
                count: 2,
            },
        },
    },
    "unlimitedscrapers#tiktok/music": {
        folder: "music",
        credits: 9,
        input: { queryParams: { music_id: "7200000000000000001" } },
    },
    "unlimitedscrapers#tiktok/music/videos": {
        folder: "music-videos",
        credits: 5,
        input: { queryParams: { music_id: "7200000000000000001" } },
    },
    "unlimitedscrapers#tiktok/search/videos": {
        folder: "search-videos",
        credits: 9,
        input: {
            queryParams: { query: "pasta recipe", sort_by: "most-liked" },
        },
    },
    "unlimitedscrapers#tiktok/search/users": {
        folder: "search-users",
        credits: 4,
        input: { queryParams: { query: "example creator" } },
    },
    "unlimitedscrapers#tiktok/search/suggestions": {
        folder: "search-suggestions",
        credits: 9,
        input: { queryParams: { query: "pasta" } },
    },
    "unlimitedscrapers#tiktok/hashtag/search": {
        folder: "hashtag-search",
        credits: 9,
        input: { queryParams: { query: "pasta", count: 2 } },
    },
    "unlimitedscrapers#tiktok/hashtag": {
        folder: "hashtag",
        credits: 9,
        input: { queryParams: { hashtag: "pasta" } },
    },
    "unlimitedscrapers#tiktok/hashtag/videos": {
        folder: "hashtag-videos",
        credits: 5,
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

Deno.test("unlimitedscrapers: every happy run settles its card and strips both billing fields", async () => {
    for (const [id, { input, credits }] of Object.entries(ENDPOINTS)) {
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
            { credits: { default: credits }, evidence: { RESULT: 1 } },
            id,
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, id);
        assertEquals("credits_remaining" in output, false, id);
        assertEquals(output.ok, true, id);
    }
});

Deno.test("unlimitedscrapers: an empty result with credits_used 0 settles 0 on every endpoint", async () => {
    for (const [id, { input }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        const body = fixture.calls[0].res.body as Record<string, Json>;
        body.data = Array.isArray(body.data) ? [] : null;
        body.has_more = false;
        body.cursor = null;
        body.credits_used = 0;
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
            { credits: {}, evidence: { RESULT: 0 } },
            id,
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, id);
    }
});

Deno.test("unlimitedscrapers: the meter is authoritative — a 0 settles 0 even when data came back", async () => {
    const id = "unlimitedscrapers#tiktok/search/videos";
    const unit = await testSealedUnit(id);
    const fixture = await happyFixture(id);
    (fixture.calls[0].res.body as Record<string, Json>).credits_used = 0;
    const result = await runEndpoint({
        unit,
        input: ENDPOINTS[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("unlimitedscrapers: a missing meter falls back to the endpoint's card", async () => {
    for (
        const id of [
            "unlimitedscrapers#tiktok/music",
            "unlimitedscrapers#tiktok/user/posts",
        ]
    ) {
        const unit = await testSealedUnit(id);
        const fixture = await happyFixture(id);
        delete (fixture.calls[0].res.body as Record<string, Json>)
            .credits_used;
        const result = await runEndpoint({
            unit,
            input: ENDPOINTS[id].input,
            mode: "replay",
            fixture,
        });
        assertEquals(
            result.usage,
            {
                credits: { default: ENDPOINTS[id].credits },
                evidence: { RESULT: 1 },
            },
            id,
        );
    }
});

Deno.test("unlimitedscrapers: a meter that disagrees with the card wins, the fold rides as mismatch", async () => {
    const id = "unlimitedscrapers#tiktok/video";
    const unit = await testSealedUnit(id);
    const fixture = await happyFixture(id);
    (fixture.calls[0].res.body as Record<string, Json>).credits_used = 9;
    const result = await runEndpoint({
        unit,
        input: ENDPOINTS[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 9 },
        evidence: { RESULT: 1 },
        mismatch: { derived: { default: 5 } },
    });
});

Deno.test("unlimitedscrapers: the pre-run estimate is one billed call at the card", async () => {
    for (const [id, { input, credits }] of Object.entries(ENDPOINTS)) {
        const unit = await testSealedUnit(id);
        const estimate = await estimateEndpoint(unit, input);
        assertEquals(
            estimate,
            { credits: { default: credits }, evidence: { RESULT: 1 } },
            id,
        );
    }
});

Deno.test("unlimitedscrapers: every documented error is data, zero usage, digested by fromError", async () => {
    const id = "unlimitedscrapers#tiktok/user/profile";
    const unit = await testSealedUnit(id);
    const cases: [number, string, boolean][] = [
        [400, "bad_request", false],
        [401, "invalid_api_key", false],
        [402, "insufficient_credits", false],
        [403, "account_suspended", false],
        [403, "following_hidden", false],
        [403, "followers_hidden", false],
        [404, "not_found", false],
        [429, "concurrency_limit", true],
        [503, "upstream_failed", true],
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
            raw: res.body,
        }, code);
    }
});

Deno.test("unlimitedscrapers: one origin, one set of usage fns across all 15; price-led descriptions", async () => {
    const bundle = await testBundle();
    const first = bundle.endpoints["unlimitedscrapers#tiktok/user/profile"];
    const origin = first.request.url.slice(
        0,
        first.request.url.indexOf("/tiktok/"),
    );
    for (const [id, { credits }] of Object.entries(ENDPOINTS)) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.evidence.$fn.key,
            first.usage.evidence.$fn.key,
            id,
        );
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assertEquals(doc.meta.categories, ["tiktok"], id);
        assertEquals(doc.timeouts, { requestMs: 45_000, runMs: 45_000 }, id);
        assertEquals(
            doc.request.url,
            origin + "/" + id.split("#")[1],
            id,
        );
        const dollars = `$${(credits / 10000).toFixed(4)}`;
        assertEquals(
            doc.meta.description?.startsWith(`${dollars} per call.`),
            true,
            id,
        );
        assertEquals(doc.meta.summary.startsWith(`${dollars}/call:`), true, id);
    }
});
