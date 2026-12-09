import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "elsinore#events";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-09): newest changes across stores, FREE settle`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}events-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { limit: 3 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const events = (result.output as { events: { kind: string }[] }).events;
    assertEquals(events.map((e) => e.kind), [
        "price_change",
        "new_listing",
        "promo_change",
    ]);
});

Deno.test(`${ID} provider error (synthetic 500): the error is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-internal-500.json`),
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: limit outside 1..200 is rejected by the compiled schema`, async () => {
    const unit = await testSealedUnit(ID);
    for (const limit of [0, 201, 1.5]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: { limit } },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    // keyless API: ELSINORE_API_KEY only opts a run in; no credential is sent
    name: `${ID} live (gated on ELSINORE_API_KEY)`,
    ignore: liveSkip("elsinore"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const events = (result.output as { events: unknown[] }).events;
        assertEquals(Array.isArray(events), true);
    },
});
