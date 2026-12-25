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

const ID = "noise#v1/transcripts/speakers";
const sharedDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT: RunInput = { queryParams: { q: "huber" } };

Deno.test(`${ID} happy (recorded): free, Noise's envelope unchanged`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${sharedDir}transcript-speakers.json`);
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

Deno.test(`${ID} provider error (recorded 429 transcripts.slow_down): isProviderError true, empty usage`, async () => {
    const unit = await testSealedUnit(ID);
    // the recorded 429 at its own request: {{request.url}}?q=huber
    const fixture = await loadFixture(`${sharedDir}rate-limited-q.json`);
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

Deno.test(`${ID}: the gate rejects an empty q or an unknown key, and passes the near twins`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const input of [
            { queryParams: { q: "" } },
            { queryParams: { q: "huber", limit: 5 } },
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
            { queryParams: { q: "h" } },
            {},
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
