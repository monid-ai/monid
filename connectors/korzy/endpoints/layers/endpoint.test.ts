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

const ID = "korzy#v1/layers";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: free catalog strips root credits while keeping nested layer credit costs`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, {}), {
        credits: {},
        evidence: {},
    });

    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}layers-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });

    const out = result.output as Record<string, Json>;
    assertEquals("credits" in out, false);
    // `pluck("$.credits")` is EXACT: nested catalog credit prices survive intact
    assertEquals((out.lookup as Record<string, Json>).credits, 1);
    assertEquals((out.records as Record<string, Json>).credits, 1);
    assertEquals((out.layers as unknown[]).length, 2);
});

Deno.test(`${ID} provider error: 401 is data and bills nothing`, async () => {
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
});

Deno.test(`${ID} schema gate: takes no endpoint params and rejects unknown top-level RunInput keys`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.input.schema.body, undefined);
    assertEquals(unit.doc.input.schema.queryParams, undefined);
    assertEquals(unit.doc.input.schema.pathParams, undefined);

    const fixture = await loadFixture(`${FIXTURES}layers-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { unexpected: true } as unknown as RunInput,
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    assertEquals(await estimateEndpoint(unit, {}), {
        credits: {},
        evidence: {},
    });
});

Deno.test({
    name: `${ID} live (gated on KORZY_API_KEY)`,
    ignore: liveSkip("korzy"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const out = result.output as Record<string, Json>;
        assertEquals("credits" in out, false);
        assert(Array.isArray(out.layers) && out.layers.length >= 40);
    },
});
