import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("celestrak: compiles all 6 free endpoints with synthesized usage fns", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("celestrak#")
    ).sort();
    assertEquals(ids, [
        "celestrak#api/v1/groups",
        "celestrak#api/v1/satellites/ground-track",
        "celestrak#api/v1/satellites/look-angles",
        "celestrak#api/v1/satellites/passes",
        "celestrak#api/v1/satellites/position",
        "celestrak#api/v1/satellites/search",
    ]);

    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.model.kind, "FREE", id);
        const estKey = doc.usage.estimate.$fn.key;
        assertEquals(
            bundle.fnTable[estKey].provenance,
            "core#usage.synthesizedEmpty",
            id,
        );
    }
});

Deno.test("celestrak#api/v1/satellites/position happy (synthetic): returns ISS geodetic position with zero usage", async () => {
    const unit = await testSealedUnit("celestrak#api/v1/satellites/position");
    const fixture = await loadFixture(`${fixturesDir}synthetic-position.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { norad_id: 25544 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });

    const output = result.output as {
        satellite: { object_name: string; norad_cat_id: number };
        position: { altitude_km: number };
    };
    assertEquals(output.satellite.object_name, "ISS (ZARYA)");
    assertEquals(output.satellite.norad_cat_id, 25544);
    assert(output.position.altitude_km > 400);
});
