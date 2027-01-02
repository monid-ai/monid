import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "village#v2/people/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    body: { prompt: "engineering leaders at Northwind Analytics", limit: 3 },
};

Deno.test(`${ID} happy (synthetic): 3 results bill ceil(3 / 5) = 1 credit`, async () => {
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
        evidence: { RESULT: 3 },
    });
    // nothing is stripped from a people search
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the fold is Village's ceil(0.2 × results), not 2 per started 10`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const [results, credits] of [[5, 1], [6, 2], [10, 2], [15, 3], [
            100,
            20,
        ]]
    ) {
        const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
        const body = fixture.calls[0].res.body as { data: Json[] };
        body.data = Array.from({ length: results }, () => body.data[0]);
        const result = await runEndpoint({
            unit,
            input: { body: { prompt: "x", limit: 100 } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, {
            credits: { default: credits },
            evidence: { RESULT: results },
        }, String(results));
    }
});

Deno.test(`${ID} empty (synthetic): no results bill nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-empty.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { prompt: "zzzz no such title", limit: 3 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider error (synthetic 400): zero usage, body relayed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { filters: { favoriteColor: "blue" }, limit: 3 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: limit and a prompt or filters are required; the network inputs are closed`, async () => {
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
            { limit: 3 },
            { prompt: "x" },
            { prompt: "x", limit: 0 },
            { prompt: "x", limit: 101 },
            // the shared key owner's network, saved lists and stream
            { prompt: "x", limit: 3, scope: "global" },
            { prompt: "x", limit: 3, scope: "network" },
            { prompt: "x", limit: 3, network_filters: {} },
            { prompt: "x", limit: 3, list_filter: { people_list_id: 1 } },
            { prompt: "x", limit: 3, specific_list_data: {} },
            { prompt: "x", limit: 3, stream: true },
            { prompt: "x", limit: 3, include_counts: "network" },
            { prompt: "x", limit: 3, include_counts: "all" },
            { prompt: "x", limit: 3, bogus: 1 },
        ]
    ) {
        await assertRejects(() => run(bad), Error, "INVALID_INPUT");
    }
    for (
        const good of [
            { prompt: "x", limit: 3 },
            { filters: { country: ["Germany"] }, limit: 3 },
            {
                prompt: "x",
                limit: 3,
                include_counts: "global",
                mode: "complex",
            },
            { prompt: "x", limit: 3, cursor: { source: "global" } },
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
            input: {
                body: { prompt: "CEO of Microsoft", mode: "lookup", limit: 1 },
            },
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
