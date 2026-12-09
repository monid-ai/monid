import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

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

Deno.test(`${ID} provider error (synthetic 404): the error is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { seller_id: "1000000000000000001" } },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}synthetic-store-events-404.json`,
        ),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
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

Deno.test({
    // keyless API: ELSINORE_API_KEY only opts a run in; no credential is sent
    name: `${ID} live (gated on ELSINORE_API_KEY)`,
    ignore: liveSkip("elsinore"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { seller_id: "7495173442985953451" },
                queryParams: { limit: 2 },
            },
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
