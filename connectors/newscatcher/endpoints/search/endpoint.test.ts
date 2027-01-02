import { assertEquals, assertRejects } from "@std/assert";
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
const ID = "newscatcher#news-api/search";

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

Deno.test("newscatcher#news-api/search happy: low effort draws 1 credit, output untouched", async () => {
    const fixture = await loadFixture(`${FIXTURES}search-low.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                q: "Nvidia",
                effort: "low",
                limit: 2,
                search_window: "1d",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("newscatcher#news-api/search default: `effort=medium` is sent when omitted, and draws 5", async () => {
    // replay matches the exact wire URL: a passing run proves the
    // binding's `effort=medium` reached the vendor
    const fixture = await loadFixture(`${FIXTURES}search-default-medium.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { q: "zzqxv nonexistent" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { CREDIT: 5 },
    });
});

Deno.test("newscatcher#news-api/search lists: `languages` joined to one comma-separated key", async () => {
    // replay matches the exact wire URL: a passing run proves the array
    // travels as ONE key, `languages=en%2Cde` (the vendor 422s a repeat)
    const fixture = await loadFixture(`${FIXTURES}search-languages.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                q: "Nvidia",
                effort: "low",
                limit: 2,
                languages: ["en", "de"],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
});

Deno.test("newscatcher#news-api/search empty: a success with no results still draws its effort's credits", async () => {
    // synthetic: the recorded default-medium chain with `results` emptied
    const fixture = await loadFixture(`${FIXTURES}synthetic-search-empty.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { q: "zzqxv nonexistent" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { CREDIT: 5 },
    });
});

Deno.test("newscatcher#news-api/search evidence: the requested effort is billed, even when the response reports another", async () => {
    const fixture = await loadFixture(`${FIXTURES}search-low.json`);
    const body = fixture.calls[0].res.body as Record<string, unknown>;
    const ranHigh = {
        ...fixture,
        calls: [{
            ...fixture.calls[0],
            res: { ...fixture.calls[0].res, body: { ...body, effort: "high" } },
        }],
    };
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                q: "Nvidia",
                effort: "low",
                limit: 2,
                search_window: "1d",
            },
        },
        mode: "replay",
        fixture: ranHigh,
    });
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
});

Deno.test("newscatcher#news-api/search provider error: 401 is data, zero usage", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}unauthorized.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { q: "Nvidia", effort: "high" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("newscatcher#news-api/search schema gate: `limit` 101 is refused, 100 passes", async () => {
    await rejects({ queryParams: { q: "Nvidia", limit: 101 } });
    await passes({ queryParams: { q: "Nvidia", limit: 100 } });
});

Deno.test({
    name: "newscatcher#news-api/search live (gated on NEWSCATCHER_API_KEY)",
    ignore: liveSkip("newscatcher"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                queryParams: {
                    q: "Nvidia",
                    effort: "low",
                    limit: 2,
                    search_window: "1d",
                    languages: ["en", "de"],
                },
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
            evidence: { CREDIT: 1 },
        });
    },
});
