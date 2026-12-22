import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "harbor#public/listings";

Deno.test("harbor: public discovery compiles with passthrough auth and FREE usage", async () => {
    const bundle = await testBundle();
    for (
        const endpointId of [
            "harbor#public/listings",
            "harbor#public/listings/{idOrSlug}",
            "harbor#public/categories",
            "harbor#public/sellers",
        ]
    ) {
        const doc = bundle.endpoints[endpointId];
        assertEquals(
            doc.request.url.startsWith("https://harbormarket.ai/"),
            true,
        );
        assertEquals(doc.usage.model.kind, "FREE");
        assertEquals(doc.usage.consolidate, undefined);
    }
});

Deno.test(`${ID} happy (recorded): listings page, free`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    assert(
        Array.isArray((result.output as Record<string, unknown>).items),
    );
});

Deno.test(`${ID}: rejects an unknown query key`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { limt: 2 } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID}: rejects a type outside the vendor enum`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { type: "invalid" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on HARBOR_API_KEY — the host takes none)`,
    ignore: liveSkip("harbor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
