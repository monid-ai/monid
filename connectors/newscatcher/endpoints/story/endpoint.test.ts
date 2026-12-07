import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "newscatcher#news-api/stories/{story_id}";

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
