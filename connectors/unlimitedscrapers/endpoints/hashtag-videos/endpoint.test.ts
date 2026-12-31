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

const ID = "unlimitedscrapers#tiktok/search-hashtag";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { queryParams: { "hashtag": "pasta", "count": 2 } };

Deno.test(`${ID} happy (synthetic): $0.000135 per call, billing fields stripped`, async () => {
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
        credits: { default: 0.000135 },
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

Deno.test(`${ID} no hashtag with exactly this name (synthetic): a billed 200 with hashtag_not_found`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    // the flag this endpoint documents, on a list endpoint's empty answer
    const body = fixture.calls[0].res.body as Record<string, Json>;
    body.hashtag_not_found = true;
    body.message = "Hashtag doesn't exist";
    body.data = [];
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.000135 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.hashtag_not_found, true);
    assertEquals(output.message, "Hashtag doesn't exist");
    assertEquals(output.data, []);
});
