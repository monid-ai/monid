import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ID = "elsinore#stores/{seller_id}/events";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-09): one store's changes, FREE settle`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}store-events-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { seller_id: "7495173442985953451" },
            queryParams: { limit: 3 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const events = (result.output as { events: { kind: string }[] }).events;
    assertEquals(events.length, 3);
    assertEquals(events.every((e) => e.kind === "delisted"), true);
});

Deno.test(`${ID}: a non-numeric seller_id is rejected by the compiled schema`, async () => {
    const unit = await testSealedUnit(ID);
    for (const seller_id of ["cosrx-us", "1234", "../events"]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { pathParams: { seller_id } },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});
