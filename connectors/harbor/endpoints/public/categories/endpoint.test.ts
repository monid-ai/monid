import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const harborLiveIgnore = Deno.permissions.querySync({ name: "net" }).state !==
    "granted";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "harbor#public/categories";

Deno.test(`${ID} happy (recorded): category tree, free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    assert(
        Array.isArray((result.output as Record<string, unknown>).categories),
    );
});

Deno.test(`${ID} provider error (synthetic): 503 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} declares no input schema`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.input.schema.body, undefined);
    assertEquals(unit.doc.input.schema.queryParams, undefined);
    assertEquals(unit.doc.input.schema.pathParams, undefined);
});

Deno.test({
    name: `${ID} live (no API key required)`,
    ignore: harborLiveIgnore,
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: {}, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const categories = (result.output as Record<string, unknown>)
            .categories;
        assertEquals(Array.isArray(categories), true);
        assert(
            (categories as Record<string, unknown>[]).length > 0,
            "category tree non-empty",
        );
    },
});
