import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "unlimitedscrapers#tiktok/video/comment/replies";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: {
        "video_id": "7300000000000000001",
        "comment_id": "7400000000000000001",
        "count": 2,
    },
};

Deno.test(`${ID} happy (synthetic): 5 credits claimed, billing fields stripped`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals("credits_used" in output, false);
    assertEquals("credits_remaining" in output, false);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    assertEquals(output.data, body.data);
    assertEquals(output.cursor, body.cursor);
    assertEquals(output.has_more, body.has_more);
});

Deno.test(`${ID}: the query is strict`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    queryParams: { ...INPUT.queryParams, not_a_param: "x" },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on UNLIMITEDSCRAPERS_API_KEY)`,
    ignore: liveSkip("unlimitedscrapers"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: {
                    "video_id": "7300000000000000001",
                    "comment_id": "7400000000000000001",
                    "count": 2,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
