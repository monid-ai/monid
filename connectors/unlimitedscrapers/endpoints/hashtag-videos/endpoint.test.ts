import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "unlimitedscrapers#tiktok/hashtag/videos";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { queryParams: { "hashtag": "pasta", "count": 2 } };

Deno.test(`${ID} happy (synthetic): $0.0005 claimed per call, billing fields stripped`, async () => {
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
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals("credits_used" in output, false);
    assertEquals("credits_remaining" in output, false);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    assertEquals(output.data, body.data);
    assertEquals(output.cursor, body.cursor);
    assertEquals(output.has_more, body.has_more);
});

Deno.test(`${ID} provider error (isProviderError true, empty usage)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}../../../fixtures/synthetic-provider-error.json`,
    );
    // the shared chain binds only the path; this endpoint's wire URL (with
    // INPUT's query string) is the one its happy chain records
    const happy = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].req.url = happy.calls[0].req.url;
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the gate rejects a non-numeric ch_id and unknown keys, and passes the near twin`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const queryParams of [
            { "hashtag": "pasta", "count": 2, "ch_id": "10x01" },
            { ...INPUT.queryParams, not_a_param: "x" },
        ] as Record<string, Json>[]
    ) {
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
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            queryParams: { "hashtag": "pasta", "count": 2, "ch_id": "1000002" },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on UNLIMITEDSCRAPERS_API_KEY)`,
    ignore: liveSkip("unlimitedscrapers"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { "hashtag": "pasta", "count": 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
    },
});

Deno.test(`${ID} no hashtag with exactly this name: final 404, uncharged`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}../../../fixtures/synthetic-provider-error.json`,
    );
    const happy = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].req.url = happy.calls[0].req.url;
    const body = {
        ok: false,
        error: {
            code: "not_found",
            message: "no TikTok hashtag with that name",
            retryable: false,
        },
        request_id: "00000000-0000-4000-8000-000000000001",
    };
    fixture.calls[0].res.status = 404;
    fixture.calls[0].res.body = body;
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "no TikTok hashtag with that name",
        code: "not_found",
        retryable: false,
        raw: body,
    });
});
