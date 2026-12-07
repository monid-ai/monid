import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "newscatcher#news-api/search";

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

Deno.test("newscatcher#news-api/search evidence: the effort the response reports wins over the request's", async () => {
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
    assertEquals(result.usage.evidence, { CREDIT: 10 });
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
