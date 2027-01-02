import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "aegis#events/get";
const EVENT_ID = "ffb9fcaf-c24b-4573-99bb-820697229f8e";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): one request billed, body passes through whole`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { event_id: EVENT_ID } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} unknown id (recorded 404): zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}not-found.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { event_id: "00000000-0000-0000-0000-000000000000" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: { type: "not_found", message: "event not found" },
    });
});

Deno.test(`${ID} provider error (recorded): a bad key is a hidden 404, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { event_id: EVENT_ID } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: { type: "not_found", message: "Not Found" },
    });
});

Deno.test(`${ID} schema gate: empty id, unknown keys and stray query are INVALID_INPUT, the twin passes`, async () => {
    const unit = await testSealedUnit(ID);
    const bad: RunInput[] = [
        { pathParams: { event_id: "" } },
        { pathParams: { event_id: EVENT_ID, other: "x" } },
        { pathParams: { event_id: EVENT_ID }, queryParams: { x: "1" } },
    ];
    for (const input of bad) {
        await assertRejects(
            () => estimateEndpoint(unit, input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    assertEquals(
        await estimateEndpoint(unit, { pathParams: { event_id: EVENT_ID } }),
        { credits: { default: 1 }, evidence: { CALL: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on AEGIS_API_KEY): a current id from search`,
    ignore: liveSkip("aegis"),
    fn: async () => {
        const search = await runEndpoint({
            unit: await testSealedUnit("aegis#events/search"),
            input: { body: { limit: 1 } },
            mode: "live",
        });
        const events = (search.output as Record<string, Json>)
            .events as Record<string, Json>[];
        assert(events.length > 0, JSON.stringify(search.output));
        const id = String(events[0].id);
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { event_id: id } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assertEquals(output.id, id);
        assert(Array.isArray(output.sources));
    },
});
