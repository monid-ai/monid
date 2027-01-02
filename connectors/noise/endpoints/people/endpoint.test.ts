import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "noise#v1/people";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const sharedDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT: RunInput = { queryParams: { q: "diamond", limit: 2 } };

Deno.test(`${ID} happy (recorded): free, Noise's envelope unchanged`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals((result.output as Record<string, Json>).success, true);
});

Deno.test(`${ID} provider error (shared 429 stand-in): isProviderError true, empty usage`, async () => {
    const unit = await testSealedUnit(ID);
    // Noise accepts every input this gate passes, so the shared recorded
    // 429 stands in for any non-2xx; it binds {{request.url}}, so it runs
    // with no filters (the gate passes the bare request)
    const fixture = await loadFixture(
        `${sharedDir}synthetic-rate-limited.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the gate rejects an unknown sort or role, a two-letter letter, limit 201, a negative offset, and passes the near twins (a non-ASCII initial among them)`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const input of [
            { queryParams: { sort: "popular" } },
            { queryParams: { role: "other" } },
            { queryParams: { letter: "di" } },
            { queryParams: { limit: 201 } },
            { queryParams: { offset: -1 } },
        ] as RunInput[]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    for (
        const input of [
            {
                queryParams: {
                    sort: "az",
                    role: "guest",
                    letter: "d",
                    limit: 200,
                    offset: 0,
                },
            },
            { queryParams: { letter: "É" } },
        ] as RunInput[]
    ) {
        assertEquals(await estimateEndpoint(unit, input), {
            credits: {},
            evidence: {},
        });
    }
});

Deno.test({
    name: `${ID} live (keyless; gated on NOISE_API_KEY, any value)`,
    ignore: liveSkip("noise"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals((result.output as Record<string, Json>).success, true);
    },
});
