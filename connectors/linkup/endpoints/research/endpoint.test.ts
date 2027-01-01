import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "linkup#research";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} completed (synthetic): polled to the report, billed by depth`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { q: "What does example.com say?", reasoningDepth: "S" },
        },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-completed.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.25 },
        evidence: { research_s: 1 },
    });
    // two reads that did not end the run, then the one that did
    assertEquals(result.timing.attempts, 3);
    const output = result.output as Record<string, Json>;
    assertEquals(output.status, "completed");
    assertEquals("id" in output, false);
    assertEquals(
        (output.output as { sources: { url: string }[] }).sources[0].url,
        "https://example.com",
    );
});

Deno.test(`${ID} failed (synthetic): the caller pays nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { q: "What does example.com say?" } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-failed.json`),
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "RESEARCH_FAILED",
        message: "The research could not be completed",
    });
});

Deno.test(`${ID} estimate: the hold is the whole task, L by default`, async () => {
    const unit = await testSealedUnit(ID);
    const hold = (body: Record<string, Json>) =>
        estimateEndpoint(unit, { body: { q: "x", ...body } });
    assertEquals(await hold({}), {
        credits: { default: 1.5 },
        evidence: { research_l: 1 },
    });
    assertEquals(await hold({ reasoningDepth: "S" }), {
        credits: { default: 0.25 },
        evidence: { research_s: 1 },
    });
    assertEquals(await hold({ reasoningDepth: "M" }), {
        credits: { default: 0.5 },
        evidence: { research_m: 1 },
    });
    assertEquals(await hold({ reasoningDepth: "XL" }), {
        credits: { default: 2.5 },
        evidence: { research_xl: 1 },
    });
});

Deno.test(`${ID}: bad bodies never reach the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const bodies: Json[] = [
        {},
        { q: "x", depth: "deep" },
        { q: "x", reasoningDepth: "XXL" },
        { q: "x", outputType: "searchResults" },
        { q: "x", mode: "pro" },
        { q: "x", fromDate: "1970-01-01" },
        {
            q: "x",
            outputType: "structured",
            structuredOutputSchema: { type: "array" },
        },
    ];
    for (const body of bodies) {
        // no fixture: an upstream call would fail the test
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    assertEquals(
        (await estimateEndpoint(unit, {
            body: {
                q: "x",
                mode: "investigate",
                outputType: "structured",
                structuredOutputSchema: { type: "object" },
                fromDate: "1970-01-02",
                toDate: null,
            },
        })).evidence,
        { research_l: 1 },
    );
});

Deno.test({
    // creates one real S task: $0.25, one to two minutes
    name: `${ID} live (gated on LINKUP_API_KEY)`,
    ignore: liveSkip("linkup"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    q: "What is example.com used for?",
                    reasoningDepth: "S",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: one priced line, settled in the dollar pool
        assertEquals(Object.keys(result.usage.evidence), ["research_s"]);
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(
            (result.output as { status: string }).status,
            "completed",
        );
    },
});
