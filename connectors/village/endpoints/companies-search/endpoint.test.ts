import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "village#v2/companies/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { body: { prompt: "analytics companies in Europe", limit: 2 } };

Deno.test(`${ID} happy (synthetic): 2 results bill 1 credit; the key owner's warmth is stripped`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 2 },
    });
    const output = result.output as {
        data: Record<string, unknown>[];
        pagination: Record<string, unknown>;
    };
    assertEquals(output.data.length, 2);
    for (const company of output.data) {
        assertEquals("warmth_score" in company, false);
        assertEquals("warmth_label" in company, false);
    }
    assertEquals(output.data[0].domain, "example.com");
    assertEquals(output.pagination.cursor, "synthetic-cursor-page-2");
});

Deno.test(`${ID} empty (synthetic): no results bill nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-empty.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "zzzz no such company", limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider error (synthetic 401): zero usage, body relayed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: limit and a prompt or filters (not both) are required; the network inputs are closed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const run = (body: Record<string, unknown>) =>
        runEndpoint({
            unit,
            input: { body: body as Record<string, Json> },
            mode: "replay",
            fixture,
        });
    for (
        const bad of [
            {},
            { limit: 2 },
            { prompt: "x" },
            { prompt: "x", limit: 2, scope: "global" },
            { prompt: "x", limit: 2, network_filters: {} },
            { prompt: "x", limit: 2, list_filter: { company_list_id: 1 } },
            { prompt: "x", limit: 2, stream: true },
            { prompt: "x", limit: 2, include_counts: "network" },
            // Village: "Send one form; prompt and filters cannot be combined"
            { prompt: "x", filters: { country: ["Germany"] }, limit: 2 },
        ]
    ) {
        await assertRejects(() => run(bad), Error, "INVALID_INPUT");
    }
    for (
        const good of [
            { prompt: "x", limit: 2 },
            { filters: { industry: ["Software Development"] }, limit: 2 },
            { prompt: "x", limit: 2, include_counts: "global" },
        ]
    ) {
        const result = await run(good);
        assertEquals(result.isProviderError, false, JSON.stringify(good));
    }
});

Deno.test({
    name: `${ID} live (gated on VILLAGE_API_KEY)`,
    ignore: liveSkip("village"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { prompt: "Stripe", mode: "lookup", limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
