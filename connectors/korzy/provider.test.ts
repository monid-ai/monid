import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/**
 * Korzy's published credit draw per endpoint (https://korzy.co/docs/ and
 * https://korzy.co/openapi.json), as each endpoint's recorded fixture settles
 * it. Every row agrees with Korzy's own `credits.charged - credits.refunded`
 * receipt so no `mismatch` key appears.
 */
const RATE: Record<
    string,
    { fixture: string; input: RunInput; usage: Record<string, unknown> }
> = {
    "korzy#v1/layers": {
        fixture: "layers-ok",
        input: {},
        usage: { credits: {}, evidence: {} },
    },
    "korzy#v1/lookup": {
        fixture: "lookup-layers-ok",
        input: {
            body: {
                address: "714 Mordecai Towne Pl, Raleigh, NC",
                at: ["parcel", "water_service", "sewer_service", "flood_zone"],
                near: { treatment_plants: {} },
            },
        },
        usage: { credits: { default: 5 }, evidence: { lookup: 1, layer: 4 } },
    },
    "korzy#v1/batch": {
        fixture: "batch-ok",
        input: {
            body: {
                items: [
                    { address: "714 Mordecai Towne Pl, Raleigh, NC" },
                    { point: { longitude: -78.627, latitude: 35.7999 } },
                ],
                at: ["parcel", "zoning"],
            },
        },
        usage: { credits: { default: 4 }, evidence: { item: 2, layer: 2 } },
    },
    "korzy#v1/records/{id}": {
        fixture: "record-ok",
        input: { pathParams: { id: "power_plants:57695" } },
        usage: { credits: { default: 1 }, evidence: { CALL: 1 } },
    },
};

const korzyIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("korzy#"))
        .sort();
};

Deno.test("korzy: literal rate table covers exactly the compiled endpoints", async () => {
    const ids = await korzyIds();
    assertEquals(ids.length, 4);
    assertEquals(ids, Object.keys(RATE).sort());
});

Deno.test("korzy: every endpoint settles its published draw and strips the root credits receipt", async () => {
    for (const [id, { fixture, input, usage }] of Object.entries(RATE)) {
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, usage, id);
        const out = result.output as Record<string, Json>;
        assertEquals("credits" in out, false, `${id} leaked root credits`);
    }
});

Deno.test("korzy: partial and full refunds settle on net credits (charged - refunded) with no mismatch", async () => {
    const cases: {
        id: string;
        fixture: string;
        input: RunInput;
        expectedNet: number;
        usage: Record<string, unknown>;
    }[] = [
        {
            id: "korzy#v1/lookup",
            fixture: "lookup-refund-ok",
            input: {
                body: {
                    address: "714 Mordecai Towne Pl, Raleigh, NC",
                    at: ["parcel", "flood_zone"],
                    near: { fiber_routes: {} },
                    parcel: { include: ["terrain"] },
                },
            },
            expectedNet: 2,
            usage: {
                credits: { default: 2 },
                evidence: { lookup: 1, layer: 1 },
            },
        },
        {
            id: "korzy#v1/batch",
            fixture: "batch-partial-error-ok",
            input: {
                body: {
                    items: [
                        { address: "714 Mordecai Towne Pl, Raleigh, NC" },
                        {
                            address:
                                "9999999 Nonexistent Fake Blvd, Nowhere, ZZ 00000",
                        },
                    ],
                    at: ["parcel", "zoning"],
                },
            },
            expectedNet: 2,
            usage: {
                credits: { default: 2 },
                evidence: { item: 1, layer: 1 },
            },
        },
        {
            id: "korzy#v1/batch",
            fixture: "batch-all-error-ok",
            input: {
                body: {
                    items: [{
                        address:
                            "9999999 Nonexistent Fake Blvd, Nowhere, ZZ 00000",
                    }],
                    at: ["parcel", "zoning"],
                },
            },
            expectedNet: 0,
            usage: { credits: {}, evidence: {} },
        },
    ];

    for (const c of cases) {
        const unit = await testSealedUnit(c.id);
        const loaded = await loadFixture(`${FIXTURES}${c.fixture}.json`);
        const rawCredits = (loaded.calls[0].res.body as Record<string, Json>)
            .credits as Record<string, number>;
        assert(
            rawCredits.refunded > 0,
            `${c.fixture} must record a positive refund`,
        );
        assertEquals(
            rawCredits.charged - rawCredits.refunded,
            c.expectedNet,
            c.fixture,
        );
        const result = await runEndpoint({
            unit,
            input: c.input,
            mode: "replay",
            fixture: loaded,
        });
        assertEquals(result.httpStatus, 200, c.fixture);
        assertEquals(result.isProviderError, false, c.fixture);
        assertEquals(result.usage, c.usage, c.fixture);
    }
});

Deno.test("korzy: unmetered response falls back to the derived fold", async () => {
    const id = "korzy#v1/lookup";
    const unit = await testSealedUnit(id);
    const fixture = await loadFixture(`${FIXTURES}lookup-layers-ok.json`);
    delete (fixture.calls[0].res.body as Record<string, Json>).credits;
    const result = await runEndpoint({
        unit,
        input: RATE[id].input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { lookup: 1, layer: 4 },
    });
});

Deno.test("korzy: fn provenance — one auth, one provider consolidate, two metered evidence fns", async () => {
    const bundle = await testBundle();
    const ids = await korzyIds();
    const base = bundle.endpoints["korzy#v1/layers"];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, base.auth.inject.$fn.key, id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            base.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
    const ownEvidence = ids.filter((id) =>
        bundle.fnTable[bundle.endpoints[id].usage.evidence.$fn.key]
            .provenance !== "core#usage.synthesizedEmpty"
    );
    assertEquals(ownEvidence.sort(), ["korzy#v1/batch", "korzy#v1/lookup"]);
});

Deno.test("korzy: every endpoint stays on https://api.korzy.co/v1/", async () => {
    const bundle = await testBundle();
    for (const id of await korzyIds()) {
        const url = bundle.endpoints[id].request.url;
        assert(
            url.startsWith("https://api.korzy.co/v1/"),
            `${id} left https://api.korzy.co/v1/: ${url}`,
        );
    }
});
