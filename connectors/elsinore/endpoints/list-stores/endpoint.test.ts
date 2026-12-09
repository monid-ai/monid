import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
