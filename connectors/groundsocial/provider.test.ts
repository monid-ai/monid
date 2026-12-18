import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * THE groundsocial suite: sixteen docs of ONE billing shape (a flat
 * PER_CALL line of N Groundsocial credits), so the tests live once here and
 * iterate the catalog. Each endpoint keeps its own recorded fixture under
 * `endpoints/<platform>/<leaf>/fixtures/happy.json`. No response carries a
 * meter, so the table below is the only thing standing between a typo and
 * a wrong bill: it mirrors `x-credits` in
 * https://groundsocial.dev/openapi.json (read 2026-12-04).
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput>;

const TIER: Record<string, number> = {
    "groundsocial#reddit/search/posts": 2,
    "groundsocial#reddit/subreddits/{name}/posts": 1,
    "groundsocial#reddit/posts/{id}": 1,
    "groundsocial#x/users/{username}/tweets": 1,
    "groundsocial#x/tweets/{id}": 1,
    "groundsocial#x/search/tweets": 10,
    "groundsocial#tiktok/search/videos": 1,
    "groundsocial#tiktok/videos/{id}/transcript": 1,
    "groundsocial#tiktok/users/{handle}": 1,
    "groundsocial#instagram/users/{username}": 1,
    "groundsocial#instagram/posts/{shortcode}/comments": 2,
    "groundsocial#youtube/videos/{id}/transcript": 2,
    "groundsocial#youtube/search": 1,
    "groundsocial#linkedin/companies/{company}": 5,
    "groundsocial#linkedin/profiles/{profile}": 5,
    "groundsocial#facebook/ads/search": 2,
};

const inputFor = (id: string): RunInput => {
    const input = INPUTS[id.split("#")[1]];
    assert(input !== undefined, `${id}: no test input in test-inputs.json`);
    return input;
};

const groundsocialIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("groundsocial#"))
        .sort();
};

/** endpoint id → its source dir (leaf names are unique per provider). */
const DIRS: Record<string, string> = {
    "groundsocial#facebook/ads/search": "facebook/facebook-ads-search",
    "groundsocial#instagram/posts/{shortcode}/comments":
        "instagram/instagram-post-comments",
    "groundsocial#instagram/users/{username}": "instagram/instagram-user",
    "groundsocial#linkedin/companies/{company}": "linkedin/linkedin-company",
    "groundsocial#linkedin/profiles/{profile}": "linkedin/linkedin-profile",
    "groundsocial#reddit/posts/{id}": "reddit/reddit-post",
    "groundsocial#reddit/search/posts": "reddit/reddit-search-posts",
    "groundsocial#reddit/subreddits/{name}/posts":
        "reddit/reddit-subreddit-posts",
    "groundsocial#tiktok/search/videos": "tiktok/tiktok-search-videos",
    "groundsocial#tiktok/users/{handle}": "tiktok/tiktok-user",
    "groundsocial#tiktok/videos/{id}/transcript":
        "tiktok/tiktok-video-transcript",
    "groundsocial#x/search/tweets": "x/x-search-tweets",
    "groundsocial#x/tweets/{id}": "x/x-tweet",
    "groundsocial#x/users/{username}/tweets": "x/x-user-tweets",
    "groundsocial#youtube/search": "youtube/youtube-search",
    "groundsocial#youtube/videos/{id}/transcript":
        "youtube/youtube-video-transcript",
};

Deno.test("groundsocial: the rate table covers exactly the catalog", async () => {
    assertEquals(await groundsocialIds(), Object.keys(TIER).sort());
    assertEquals(
        Object.keys(INPUTS).sort(),
        Object.keys(TIER).map((id) => id.split("#")[1]).sort(),
    );
});

Deno.test("groundsocial: every endpoint settles its flat credit price on a recorded 2xx", async () => {
    for (const id of await groundsocialIds()) {
        const fixture = await loadFixture(
            `${HERE}endpoints/${DIRS[id]}/fixtures/happy.json`,
        );
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, {
            credits: { default: TIER[id] },
            evidence: { CALL: 1 },
        }, id);
        assertEquals(result.output, fixture.calls[0].res.body, id);
    }
});

Deno.test("groundsocial: 402 out of credits settles at zero and digests the error body", async () => {
    const id = "groundsocial#reddit/search/posts";
    const fixture = await loadFixture(
        `${HERE}fixtures/synthetic-insufficient-credits.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as {
        message?: string;
        code?: string;
        retryable?: boolean;
        raw?: unknown;
    };
    assertEquals(output.code, "insufficient_credits");
    assertEquals(output.retryable, false);
    assert(output.message?.includes("credits"));
    assertEquals(output.raw, fixture.calls[0].res.body);
});

Deno.test("groundsocial: 503 upstream_unavailable is free and marked retryable", async () => {
    const id = "groundsocial#x/search/tweets";
    const fixture = await loadFixture(
        `${HERE}fixtures/synthetic-upstream-unavailable.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code?: string; retryable?: boolean };
    assertEquals(output.code, "upstream_unavailable");
    assertEquals(output.retryable, true);
});

Deno.test({
    name:
        "groundsocial: live 1-credit reads (gated on GROUNDSOCIAL_CREDENTIALS_API_KEY)",
    ignore: liveSkip("groundsocial"),
    fn: async () => {
        for (
            const id of [
                "groundsocial#reddit/subreddits/{name}/posts",
                "groundsocial#tiktok/users/{handle}",
            ]
        ) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input: inputFor(id),
                mode: "live",
            });
            assertEquals(result.httpStatus, 200, id);
            assertEquals(result.usage, {
                credits: { default: TIER[id] },
                evidence: { CALL: 1 },
            }, id);
        }
    },
});

Deno.test("groundsocial: a recorded 404 (TikTok video without captions) is free", async () => {
    const id = "groundsocial#tiktok/videos/{id}/transcript";
    const fixture = await loadFixture(
        `${HERE}endpoints/${DIRS[id]}/fixtures/no-captions.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { pathParams: { id: "7715242805588774166" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { code?: string }).code,
        "target_not_found",
    );
});
