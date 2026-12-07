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
const ID = "newscatcher#news-api/articles";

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

Deno.test("newscatcher#news-api/articles happy: `languages` joined to one comma-separated key, 5 credits flat", async () => {
    // replay matches the exact wire URL: a passing run proves the array
    // travels as ONE key, `languages=en%2Cde` (the vendor 422s a repeat)
    const fixture = await loadFixture(
        `${FIXTURES}articles-page.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                q: "Ozempic AND shortage",
                languages: ["en", "de"],
                page_size: 2,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("newscatcher#news-api/articles provider error: 401 is data, zero usage", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}unauthorized.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { q: "Nvidia" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("newscatcher#news-api/articles schema gate: `page_size` 101 is refused, 100 passes", async () => {
    await rejects({ queryParams: { q: "Nvidia", page_size: 101 } });
    await passes({ queryParams: { q: "Nvidia", page_size: 100 } });
});

Deno.test({
    name: "newscatcher#news-api/articles live (gated on NEWSCATCHER_API_KEY)",
    ignore: liveSkip("newscatcher"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                queryParams: {
                    q: "Nvidia",
                    from_date: "1 day ago",
                    page_size: 1,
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
            credits: { default: 5 },
            evidence: { CALL: 1 },
        });
        const output = result.output as { total_hits: unknown };
        assertEquals(typeof output.total_hits, "number");
    },
});
