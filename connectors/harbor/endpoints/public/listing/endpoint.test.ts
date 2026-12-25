import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const harborLiveIgnore = Deno.permissions.querySync({ name: "net" }).state !==
    "granted";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "harbor#public/listings/{idOrSlug}";

Deno.test(`${ID} happy (recorded): listing detail, free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const id = "b8a472af-b0a7-4017-960b-1a7c40718826";
    const result = await runEndpoint({
        unit,
        input: { pathParams: { idOrSlug: id } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const listing = (result.output as Record<string, Record<string, unknown>>)
        .listing;
    assertEquals(listing.id, id);
    assertEquals(typeof listing.description, "string");
});

Deno.test(`${ID} provider error (synthetic): 404 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: {
                idOrSlug: "00000000-0000-4000-8000-000000000000",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: rejects an extra path param key`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const id = "b8a472af-b0a7-4017-960b-1a7c40718826";
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    pathParams: {
                        idOrSlug: id,
                        slug: "extra",
                    } as Record<string, string>,
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { pathParams: { idOrSlug: id } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (no API key required)`,
    ignore: harborLiveIgnore,
    fn: async () => {
        const list = await runEndpoint({
            unit: await testSealedUnit("harbor#public/listings"),
            input: { queryParams: { limit: 1 } },
            mode: "live",
        });
        const items = (list.output as Record<string, unknown[]>).items;
        assert(items.length > 0, "expected at least one public listing");
        const id = String((items[0] as Record<string, unknown>).id);
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { idOrSlug: id } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const listing =
            (result.output as Record<string, Record<string, unknown>>)
                .listing;
        assertEquals(listing.id, id);
        assertEquals(typeof listing.title, "string");
        assertEquals(typeof listing.url, "string");
    },
});
