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

const ID = "korzy#v1/lookup";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy geocode: default at=['parcel'] settles at 1 credit`, async () => {
    const unit = await testSealedUnit(ID);
    const input = { body: { address: "1600 Glenarm Pl, Denver, CO 80202" } };

    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 1 },
        evidence: { lookup: 1 },
    });

    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}lookup-geocode-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { lookup: 1 },
    });
    const out = result.output as Record<string, Json>;
    assertEquals("credits" in out, false);
    assert(out.point !== undefined);
    const at = out.at as Record<string, Json>;
    assertEquals((at.parcel as unknown[]).length, 2);
});

Deno.test(`${ID} happy multi-layer: 3 paid at layers + 1 near layer settles at 5 credits`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        body: {
            address: "714 Mordecai Towne Pl, Raleigh, NC",
            at: ["parcel", "water_service", "sewer_service", "flood_zone"],
            near: { treatment_plants: {} },
        },
    };

    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 5 },
        evidence: { lookup: 1, layer: 4 },
    });

    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}lookup-layers-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { lookup: 1, layer: 4 },
    });
    const out = result.output as Record<string, Json>;
    assertEquals("credits" in out, false);
    const at = out.at as Record<string, Json>;
    assertEquals((at.parcel as unknown[]).length, 1);
    assertEquals((at.water_service as unknown[]).length, 1);
    assertEquals((at.sewer_service as unknown[]).length, 1);
    assertEquals((at.flood_zone as unknown[]).length, 1);
    const near = out.near as Record<string, Record<string, Json>>;
    assertEquals((near.treatment_plants.items as unknown[]).length, 2);
});

Deno.test(`${ID} partial refund: not_covered near layer and terrain estimate 5 and settle net 2`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        body: {
            address: "714 Mordecai Towne Pl, Raleigh, NC",
            at: ["parcel", "flood_zone"],
            near: { fiber_routes: {} },
            parcel: { include: ["terrain"] },
        },
    };

    // Pre-run promise: 1 base + 1 flood_zone + 1 fiber_routes + 2 terrain = 5
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 5 },
        evidence: { lookup: 1, layer: 2, terrain: 1 },
    });

    // Wire response refunds fiber_routes (1) + parcel.terrain (2) = 3; net = 2
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}lookup-refund-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { lookup: 1, layer: 1 },
    });
});

Deno.test(`${ID} unknown coverage: partial-coverage layers returning unknown are charged`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        body: {
            address: "714 Mordecai Towne Pl, Raleigh, NC",
            at: ["parcel", "wetlands"],
            near: { grid_capacity: {} },
        },
    };

    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 3 },
        evidence: { lookup: 1, layer: 2 },
    });

    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}lookup-unknown-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { lookup: 1, layer: 2 },
    });
});

Deno.test(`${ID} estimate wildcard: at='*' quotes 1 base + 24 paid at layers (+2 with terrain)`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: { address: "1600 Glenarm Pl, Denver, CO 80202", at: "*" },
        }),
        { credits: { default: 25 }, evidence: { lookup: 1, layer: 24 } },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                address: "1600 Glenarm Pl, Denver, CO 80202",
                at: "*",
                parcel: { include: ["terrain"] },
            },
        }),
        {
            credits: { default: 27 },
            evidence: { lookup: 1, layer: 24, terrain: 1 },
        },
    );
});

Deno.test(`${ID} provider errors: 404 address_not_found and 401 settle at zero`, async () => {
    const unit = await testSealedUnit(ID);

    const notFound = await runEndpoint({
        unit,
        input: {
            body: { address: "999999 Nonexistent Way, Denver, CO 80202" },
        },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}lookup-not-found.json`),
    });
    assertEquals(notFound.httpStatus, 404);
    assertEquals(notFound.isProviderError, true);
    assertEquals(notFound.usage, { credits: {}, evidence: {} });

    const unauth = await runEndpoint({
        unit,
        input: { body: { address: "1600 Glenarm Pl, Denver, CO 80202" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}unauthorized-post.json`),
    });
    assertEquals(unauth.httpStatus, 401);
    assertEquals(unauth.isProviderError, true);
    assertEquals(unauth.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gates: unknown layers and excluded owner field group fail before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}lookup-geocode-ok.json`);

    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        address: "1600 Glenarm Pl, Denver, CO 80202",
                        at: ["parcel", "not_a_layer"],
                    },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        address: "1600 Glenarm Pl, Denver, CO 80202",
                        parcel: { fields: ["identity", "owner"] },
                    },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    // Accepted twin proved via pure estimate (no wire call)
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                address: "1600 Glenarm Pl, Denver, CO 80202",
                at: ["parcel", "zoning"],
                parcel: { fields: ["identity", "land"] },
            },
        }),
        { credits: { default: 2 }, evidence: { lookup: 1, layer: 1 } },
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
                body: { address: "1600 Glenarm Pl, Denver, CO 80202" },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(typeof result.usage.evidence.lookup, "number");
        const out = result.output as Record<string, Json>;
        assertEquals("credits" in out, false);
        assert(out.point !== undefined);
    },
});
