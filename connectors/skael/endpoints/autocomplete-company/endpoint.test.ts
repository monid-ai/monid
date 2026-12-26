import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "skael#api/enrichments/autocomplete_company";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID}: a match settles the 1 credit on Skael's receipt`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "Musterfirma" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-autocomplete.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
});

Deno.test(`${ID} estimate: 1 credit`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { query: "Musterfirma" },
    });
    assertEquals(usage.credits, { default: 1 });
});

Deno.test(`${ID}: the gate rejects a query under three characters`, async () => {
    await assertRejects(
        async () =>
            runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: { query: "ab" } },
                mode: "replay",
                fixture: await loadFixture(
                    `${chains}synthetic-autocomplete.json`,
                ),
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live: a typeahead settles on Skael's receipt`,
    ignore: liveSkip("skael"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { query: "Siemens" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        // The live charge depends on what Skael finds; exact receipts are
        // asserted in the replay tests.
        assertEquals(typeof result.usage.evidence.CREDIT, "number");
        assertEquals(typeof result.output, "object");
    },
});
