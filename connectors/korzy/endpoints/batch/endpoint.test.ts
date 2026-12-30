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

const ID = "korzy#v1/batch";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: 2 items with zoning estimate and settle at 4 credits`, async () => {
    const unit = await testSealedUnit(ID);
    const input: RunInput = {
        body: {
            items: [
                { address: "714 Mordecai Towne Pl, Raleigh, NC" },
                { point: { longitude: -78.627, latitude: 35.7999 } },
            ],
            at: ["parcel", "zoning"],
        },
    };

    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 4 },
        evidence: { item: 2, layer: 2 },
    });

    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}batch-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { item: 2, layer: 2 },
    });
    const out = result.output as Record<string, Json>;
    assertEquals("credits" in out, false);
    assertEquals((out.results as unknown[]).length, 2);
});

Deno.test(`${ID} partial failure: failed item is refunded, settling 2 instead of 4`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        body: {
            items: [
                { address: "714 Mordecai Towne Pl, Raleigh, NC" },
                {
                    address: "9999999 Nonexistent Fake Blvd, Nowhere, ZZ 00000",
                },
            ],
            at: ["parcel", "zoning"],
        },
    };

    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 4 },
        evidence: { item: 2, layer: 2 },
    });

    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}batch-partial-error-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { item: 1, layer: 1 },
    });
});

Deno.test(`${ID} all items failed: 200 response settles at zero credits`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        body: {
            items: [{
                address: "9999999 Nonexistent Fake Blvd, Nowhere, ZZ 00000",
            }],
            at: ["parcel", "zoning"],
        },
    };

    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 2 },
        evidence: { item: 1, layer: 1 },
    });

    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}batch-all-error-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} provider error: 401 is data and bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                items: [{ address: "1600 Glenarm Pl, Denver, CO 80202" }],
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}unauthorized-post.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: items count outside 1..25 is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}batch-ok.json`);

    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { items: [] } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    const tooMany = Array.from({ length: 26 }, () => ({
        point: { longitude: -78.627, latitude: 35.7999 },
    }));
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { items: tooMany } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    // Accepted twin: 25 items accepted cleanly through pure estimate
    const maxItems = Array.from({ length: 25 }, () => ({
        point: { longitude: -78.627, latitude: 35.7999 },
    }));
    assertEquals(
        await estimateEndpoint(unit, { body: { items: maxItems } }),
        { credits: { default: 25 }, evidence: { item: 25 } },
    );
});

Deno.test({
    name: `${ID} live (gated on KORZY_API_KEY)`,
    ignore: liveSkip("korzy"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    items: [{ address: "1600 Glenarm Pl, Denver, CO 80202" }],
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(typeof result.usage.evidence.item, "number");
        const out = result.output as Record<string, Json>;
        assertEquals("credits" in out, false);
        assert(Array.isArray(out.results) && out.results.length === 1);
    },
});
