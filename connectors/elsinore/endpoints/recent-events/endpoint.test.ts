import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
