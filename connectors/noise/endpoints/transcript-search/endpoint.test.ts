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

const ID = "noise#v1/transcripts/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = { queryParams: { q: "sleep and caffeine", limit: 2 } };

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

Deno.test(`${ID} provider error (recorded 404 transcripts.not_found): isProviderError true, empty usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}error.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "sleep", episode: "no-such-episode" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the gate rejects a one-letter q, a blank or space-padded one-letter q, a missing q, limit 21, negative days, an unknown role or key, and passes the near twin`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const input of [
            { queryParams: { q: "s" } },
            { queryParams: { q: "  " } },
            { queryParams: { q: " s " } },
            { queryParams: { limit: 2 } },
            { queryParams: { q: "sleep", limit: 21 } },
            { queryParams: { q: "sleep", days: -1 } },
            { queryParams: { q: "sleep", role: "other" } },
            { queryParams: { q: "sleep", rerank: "1" } },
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
                    q: "sl",
                    limit: 20,
                    days: 0,
                    speaker: "Ben Thompson",
                    role: "guest",
                },
            },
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
