import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Every UnlimitedScrapers endpoint and the folder holding its happy chain.
 * The draw is the vendor's public card — 1 credit ($0.0005) per successful
 * call on every TikTok endpoint — written as a LITERAL (deriving it from
 * the docs would make the test a tautology). A new endpoint must add its
 * row here.
 */
const ENDPOINTS: Record<string, { folder: string; input: RunInput }> = {
    "unlimitedscrapers#tiktok/user/posts": {
        folder: "user-posts",
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/user/profile": {
        folder: "user-profile",
        input: { queryParams: { username: "tiktok" } },
    },
    "unlimitedscrapers#tiktok/user/followers": {
        folder: "user-followers",
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/user/following": {
        folder: "user-following",
        input: { queryParams: { username: "tiktok", count: 2 } },
    },
    "unlimitedscrapers#tiktok/video": {
        folder: "video",
        input: { queryParams: { video_id: "7300000000000000001" } },
    },
    "unlimitedscrapers#tiktok/video/comments": {
        folder: "video-comments",
        input: { queryParams: { video_id: "7300000000000000001", count: 2 } },
    },
    "unlimitedscrapers#tiktok/video/comment/replies": {
        folder: "video-comment-replies",
        input: {
            queryParams: {
                video_id: "7300000000000000001",
                comment_id: "7400000000000000001",
                count: 2,
            },
        },
    },
    "unlimitedscrapers#tiktok/feed": { folder: "feed", input: {} },
    "unlimitedscrapers#tiktok/music": {
        folder: "music",
        input: { queryParams: { music_id: "7200000000000000001" } },
    },
    "unlimitedscrapers#tiktok/music/videos": {
        folder: "music-videos",
        input: { queryParams: { music_id: "7200000000000000001" } },
    },
    "unlimitedscrapers#tiktok/search/videos": {
        folder: "search-videos",
        input: {
            queryParams: { query: "pasta recipe", sort_by: "most-liked" },
        },
    },
    "unlimitedscrapers#tiktok/search/users": {
        folder: "search-users",
        input: { queryParams: { query: "example creator" } },
    },
    "unlimitedscrapers#tiktok/search/suggestions": {
        folder: "search-suggestions",
        input: { queryParams: { query: "pasta" } },
    },
    "unlimitedscrapers#tiktok/hashtag/search": {
        folder: "hashtag-search",
        input: { queryParams: { query: "pasta", count: 2 } },
    },
    "unlimitedscrapers#tiktok/hashtag": {
        folder: "hashtag",
        input: { queryParams: { hashtag: "pasta" } },
    },
    "unlimitedscrapers#tiktok/hashtag/videos": {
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

Deno.test("unlimitedscrapers: the table covers exactly the 16 compiled endpoints", async () => {
    const compiled = await ids();
    assertEquals(compiled.length, 16);
    assertEquals(compiled, Object.keys(ENDPOINTS).sort());
});

Deno.test("unlimitedscrapers: every happy run settles 1 credit and strips both billing fields", async () => {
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
            { credits: { default: 1 }, evidence: { CALL: 1 } },
            id,
        );
        const output = result.output as Record<string, Json>;
        assertEquals("credits_used" in output, false, id);
        assertEquals("credits_remaining" in output, false, id);
        assertEquals(output.ok, true, id);
    }
});

Deno.test("unlimitedscrapers: an Unlimited-plan key (credits_used 0) or a missing meter settles the card", async () => {
    const id = "unlimitedscrapers#tiktok/feed";
    const unit = await testSealedUnit(id);
    for (const meter of [0, undefined]) {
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
            { credits: { default: 1 }, evidence: { CALL: 1 } },
            String(meter),
        );
    }
});

Deno.test("unlimitedscrapers: an empty page is a successful, billed call", async () => {
    const id = "unlimitedscrapers#tiktok/search/users";
    const unit = await testSealedUnit(id);
    const fixture = await happyFixture(id);
    (fixture.calls[0].res.body as Record<string, Json>).data = [];
    const result = await runEndpoint({
        unit,
        input: ENDPOINTS[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals((result.output as Record<string, Json>).data, []);
});

Deno.test("unlimitedscrapers: a vendor meter above the card wins, the fold rides as mismatch", async () => {
    const id = "unlimitedscrapers#tiktok/feed";
    const unit = await testSealedUnit(id);
    const fixture = await happyFixture(id);
    (fixture.calls[0].res.body as Record<string, Json>).credits_used = 2;
    const result = await runEndpoint({
        unit,
        input: ENDPOINTS[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CALL: 1 },
        mismatch: { derived: { default: 1 } },
    });
});

Deno.test("unlimitedscrapers: every documented error is data, zero usage, digested by fromError", async () => {
    const id = "unlimitedscrapers#tiktok/feed";
    const unit = await testSealedUnit(id);
    const cases: [number, string, boolean][] = [
        [400, "bad_request", false],
        [401, "invalid_api_key", false],
        [402, "insufficient_credits", false],
        [403, "account_suspended", false],
        [404, "not_found", false],
        [429, "concurrency_limit", true],
        [503, "upstream_failed", true],
    ];
    for (const [status, code, retryable] of cases) {
        const fixture = await loadFixture(
            `${HERE}fixtures/synthetic-provider-error.json`,
        );
        const res = fixture.calls[0].res;
        res.status = status;
        res.body = {
            ok: false,
            error: { code, message: `synthetic ${code}`, retryable },
        };
        const result = await runEndpoint({
            unit,
            input: {},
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

Deno.test("unlimitedscrapers: one inject, one consolidate, one fromError across all 16; tiktok category; 45 s timeouts", async () => {
    const bundle = await testBundle();
    const first = bundle.endpoints["unlimitedscrapers#tiktok/feed"];
    for (const id of await ids()) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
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
            doc.request.url.startsWith(
                "https://api.unlimitedscrapers.com/v1/tiktok/",
            ),
            true,
            id,
        );
        assertEquals(
            doc.meta.description?.startsWith("$0.0005 per call."),
            true,
            id,
        );
    }
});
