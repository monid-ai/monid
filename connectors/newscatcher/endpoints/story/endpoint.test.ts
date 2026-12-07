import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import type { RunInput } from "@shared/core";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "newscatcher#news-api/stories/{story_id}";

/** Pre-flight gate on the sealed unit: INVALID_INPUT before any wire. */
const rejects = async (input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );
const passes = async (input: RunInput) =>
    await estimateEndpoint(await testSealedUnit(ID), input);

Deno.test("newscatcher#news-api/stories/{story_id} happy: 1 credit flat, output untouched", async () => {
    const fixture = await loadFixture(`${FIXTURES}story.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { story_id: "da1820a32be56c9736f02411ae346540" },
            queryParams: { limit: 2 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("newscatcher#news-api/stories/{story_id} not found: 404 is data, zero usage", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}story-not-found.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { story_id: "00000000-0000-0000-0000-000000000000" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("newscatcher#news-api/stories/{story_id} schema gate: `limit` 0 and a non-UUID id are refused, near twins pass", async () => {
    await rejects({
        pathParams: { story_id: "da1820a32be56c9736f02411ae346540" },
        queryParams: { limit: 0 },
    });
    await passes({
        pathParams: { story_id: "da1820a32be56c9736f02411ae346540" },
        queryParams: { limit: 1 },
    });
    await rejects({ pathParams: { story_id: "-".repeat(32) } });
    await rejects({
        pathParams: { story_id: "da1820a3-2be56c97-36f0-2411ae346540" },
    });
    await passes({
        pathParams: { story_id: "da1820a3-2be5-6c97-36f0-2411ae346540" },
    });
});

Deno.test({
    name:
        "newscatcher#news-api/stories/{story_id} live: a story id from a low-effort search (gated on NEWSCATCHER_API_KEY)",
    ignore: liveSkip("newscatcher"),
    fn: async () => {
        const search = await runEndpoint({
            unit: await testSealedUnit("newscatcher#news-api/search"),
            input: {
                queryParams: {
                    q: "Nvidia",
                    effort: "low",
                    limit: 1,
                    search_window: "1d",
                },
            },
            mode: "live",
        });
        const storyId = (search.output as {
            results: { story: { id: string | null } }[];
        }).results[0]?.story.id;
        assert(storyId, JSON.stringify(search.output));
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                pathParams: { story_id: storyId },
                queryParams: { limit: 5 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: 1 },
            evidence: { CALL: 1 },
        });
    },
});
