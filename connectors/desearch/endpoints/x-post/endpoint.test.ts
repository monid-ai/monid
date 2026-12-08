import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "desearch#twitter/post";
const POST_ID = "2130218325149974820";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): cost_usd claim equals the fold, billing fields leave the payload`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { id: POST_ID } },
        mode: "replay",
        fixture: await loadFixture(`${chains}x-post-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // claim $0.00015 == pinned PER_CALL $0.00015: no mismatch key
    assertEquals(result.usage, {
        credits: { default: 0.00015 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.id, POST_ID);
    for (const key of ["cost_usd", "usage_count", "service", "currency"]) {
        assertEquals(key in output, false, key);
    }
    assert(typeof output.text === "string");
});

Deno.test(`${ID} not found (recorded 404): zero usage, detail surfaced`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { id: "1" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}x-post-not-found.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Post not found",
    );
});

Deno.test(`${ID} schema gate: id must be numeric`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}x-post-ok.json`);
    for (
        const queryParams of <Record<string, Json>[]> [{}, { id: "abc" }, {
            id: POST_ID,
            x: 1,
        }]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on DESEARCH_API_KEY)`,
    ignore: liveSkip("desearch"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { id: POST_ID } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { CALL: 1 });
        assert(!("cost_usd" in (result.output as Record<string, unknown>)));
    },
});
