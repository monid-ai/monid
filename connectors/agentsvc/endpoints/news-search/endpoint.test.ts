import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const EXAMPLE: Record<string, Json> = { "query": "AI agents", "limit": 5 };

Deno.test("agentsvc#news-search happy (recorded): $0.005 per call, the envelope unwraps to data", async () => {
    const unit = await testSealedUnit("agentsvc#news-search");
    const fixture = await loadFixture(
        fromFileUrl(new URL("./fixtures/news-search-ok.json", import.meta.url)),
    );
    const result = await runEndpoint({
        unit,
        input: { body: EXAMPLE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("success" in output, false);
    assertEquals("data" in output, false);
    assert(Object.keys(output).length > 0, "unwrapped data is not empty");
});

Deno.test("agentsvc#news-search: invalid input is rejected before the wire call", async () => {
    const unit = await testSealedUnit("agentsvc#news-search");
    const fixture = await loadFixture(
        fromFileUrl(new URL("./fixtures/news-search-ok.json", import.meta.url)),
    );
    const rejected: Json[] = [
        {},
        { "query": "  " },
        { "query": "x", "limit": 101 },
        { "query": "x", "days": 15 },
        { "query": "x", "sort": "top" },
        { "query": "x", "category": "sport" },
        { "query": "x", "tone": "happy" },
        {
            "query": "x",
            "domains": [
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
                "a.com",
            ],
        },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
});

Deno.test({
    name: "agentsvc#news-search live (gated on AGENTSVC_API_KEY)",
    ignore: liveSkip("agentsvc"),
    fn: async () => {
        const unit = await testSealedUnit("agentsvc#news-search");
        const result = await runEndpoint({
            unit,
            input: { body: EXAMPLE },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
        assertEquals(result.usage.credits.default, 0.005);
    },
});
