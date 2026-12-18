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

const ID = "korzy#v1/records/{id}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { pathParams: { id: "power_plants:57695" } };

Deno.test(`${ID} happy: flat 1 credit and colon URL-encoded on the wire`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, INPUT), {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });

    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}record-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    const out = result.output as Record<string, Json>;
    assertEquals("credits" in out, false);
    assertEquals(out.id, "power_plants:57695");
    assert(out.geometry !== undefined);
});

Deno.test(`${ID} provider errors: 404 record_not_found and 401 settle at zero`, async () => {
    const unit = await testSealedUnit(ID);

    const notFound = await runEndpoint({
        unit,
        input: { pathParams: { id: "power_plants:0" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}record-not-found.json`),
    });
    assertEquals(notFound.httpStatus, 404);
    assertEquals(notFound.isProviderError, true);
    assertEquals(notFound.usage, { credits: {}, evidence: {} });

    const unauth = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}unauthorized-record.json`),
    });
    assertEquals(unauth.httpStatus, 401);
    assertEquals(unauth.isProviderError, true);
    assertEquals(unauth.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: empty id is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}record-ok.json`);

    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { id: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    // Accepted twin proven through pure estimate
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: { id: "power_plants:57695" },
        }),
        { credits: { default: 1 }, evidence: { CALL: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on KORZY_API_KEY)`,
    ignore: liveSkip("korzy"),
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
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(typeof result.usage.evidence.CALL, "number");
        const out = result.output as Record<string, Json>;
        assertEquals("credits" in out, false);
        assertEquals(out.id, "power_plants:57695");
    },
});
