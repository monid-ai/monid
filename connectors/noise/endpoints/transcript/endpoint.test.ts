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

const ID = "noise#v1/transcripts/episodes/{id}";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    pathParams: { id: "acquired-4-4" },
    queryParams: { limit: 3 },
};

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
    const fixture = await loadFixture(
        `${fixturesDir}../../../fixtures/rate-limited.json`,
    );
    // Noise accepts every input this gate passes, so the shared recorded
    // 429 stands in for any non-2xx, bound to this endpoint's own request
    const happy = await loadFixture(`${fixturesDir}happy.json`);
    fixture.calls[0].req.url = happy.calls[0].req.url;
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the gate rejects limit 0 or 501, a negative from, an empty id or an unknown key, and passes the near twin`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const input of [
            { pathParams: { id: "acquired-4-4" }, queryParams: { limit: 501 } },
            { pathParams: { id: "acquired-4-4" }, queryParams: { limit: 0 } },
            { pathParams: { id: "acquired-4-4" }, queryParams: { from: -1 } },
            { pathParams: { id: "" } },
            { pathParams: { id: "acquired-4-4" }, queryParams: { page: 2 } },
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
                pathParams: { id: "acquired-4-4" },
                queryParams: { limit: 500, from: 0 },
            },
            { pathParams: { id: "acquired-4-4" } },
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
