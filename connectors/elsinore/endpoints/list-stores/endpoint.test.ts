import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "elsinore#stores";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-09): one store by id, FREE settle`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}stores-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { ids: "7495173442985953451" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // no output projection: the captured body IS the contract
    assertEquals(result.output, fixture.calls[0].res.body);
    const stores = (result.output as { stores: { slug: string }[] }).stores;
    assertEquals(stores.map((s) => s.slug), ["cosrx-us"]);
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

Deno.test(`${ID}: a malformed ids list is rejected by the compiled schema`, async () => {
    const unit = await testSealedUnit(ID);
    for (const ids of ["", "abc", "7495173442985953451,", "1234"]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: { ids } },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test(`${ID}: ids caps at 120 — 121 is rejected before the wire, 120 passes`, async () => {
    const unit = await testSealedUnit(ID);
    const idList = (n: number) =>
        Array.from({ length: n }, (_, i) => String(10_000 + i)).join(",");
    // no fixture: any upstream call fails the run with a non-INVALID_INPUT
    // error, so INVALID_INPUT here means the gate fired before the wire
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { ids: idList(121) } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { queryParams: { ids: idList(120) } },
        mode: "replay",
    });
});

Deno.test({
    // keyless API: ELSINORE_API_KEY only opts a run in; no credential is sent
    name: `${ID} live (gated on ELSINORE_API_KEY)`,
    ignore: liveSkip("elsinore"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { ids: "7495173442985953451" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const stores = (result.output as { stores: unknown[] }).stores;
        assertEquals(Array.isArray(stores), true);
    },
});
