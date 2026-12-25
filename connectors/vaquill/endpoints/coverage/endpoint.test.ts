import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "vaquill#us/statutes/coverage";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: free, and its receipt under meta leaves the payload`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}coverage-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the fixture carries its receipt under `meta`, not at the root; that
    // copy leaves the payload too, as every other endpoint's root one does
    const body = result.output as Record<string, Json>;
    assertEquals("creditsConsumed" in body, false);
    assertEquals(
        "creditsConsumed" in (body.meta as Record<string, Json>),
        false,
    );
    assert(body.data !== undefined);
});

Deno.test(`${ID} provider error: a 401 is data, and bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}unauthorized-get.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { detail: "Invalid or expired API key" });
});

Deno.test(`${ID} schema gate: bad input is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const queryParams of [
            { "state": "zz" },
            { "state": "CA" },
            { "include": [] },
            { "include": ["courts"] },
            { "corpusType": "USC" },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, { queryParams }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the accepted twins
    await estimateEndpoint(unit, {});
    await estimateEndpoint(unit, {
        "queryParams": { "state": "ca", "include": ["codes", "billFacets"] },
    });
});

Deno.test({
    name: `${ID} live (gated on VAQUILL_API_KEY)`,
    ignore: liveSkip("vaquill"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // free stays free: nothing may settle against the pool
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assert((result.output as Record<string, Json>).data !== undefined);
    },
});
