import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "channel3#v1/lookup";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const URL_IN =
    "https://www.nike.com/t/air-force-1-07-mens-shoes-jBrhbr/CW2288-111";
// a retailer page that is a product page today: product pages move, so the
// live URL is the operator's (v1's smoke test took it the same way)
const LIVE_URL = Deno.env.get("CHANNEL3_E2E_LOOKUP_URL");

const run = async (input: RunInput, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

Deno.test(`${ID} happy (recorded): one flat credit, rates stripped, disclosure added`, async () => {
    const fixture = await loadFixture(`${FIXTURES}lookup.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: URL_IN } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    const raw = fixture.calls[0].res.body as Record<string, Json>;
    assert(JSON.stringify(raw).includes("max_commission_rate"));
    const output = result.output as Record<string, Json>;
    assertEquals(output.disclosure, DISCLOSURE);
    assertEquals((output.product as Record<string, Json>).id, "ycrRQO5");
    assertEquals(JSON.stringify(output).includes("max_commission_rate"), false);
});

Deno.test(`${ID} a URL the catalog cannot resolve is a 404, data and free`, async () => {
    const result = await run(
        { body: { url: URL_IN, realtime_fetch: false } },
        "synthetic-not-found-post",
    );
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} a page that is not a product page is a 422 (recorded), data and free`, async () => {
    const result = await run(
        { body: { url: "https://www.example.com/collections/shoes" } },
        "lookup-not-a-product-page",
    );
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { detail: "URL is not a product page" });
});

Deno.test(`${ID} the vendor's freshness defaults are not injected: the wire body is the input`, async () => {
    // replay matches method and URL only, so capture the issued body
    const bodies: unknown[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                bodies.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    new Response(JSON.stringify({ product: { id: "p" } }), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body: { url: URL_IN } });
    assertEquals(bodies, [{ url: URL_IN }]);
});

Deno.test(`${ID} schema gate: an http(s) page URL, strict body`, async () => {
    const bad: Json[] = [
        {},
        { url: "ftp://example.com/p" },
        { url: "not a url" },
        { url: "https://" },
        { url: URL_IN, max_staleness_hours: 0 },
        { url: URL_IN, cache: false },
    ];
    for (const body of bad) {
        await assertRejects(
            async () =>
                await estimateEndpoint(await testSealedUnit(ID), { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            body: { url: URL_IN, realtime_fetch: true, max_staleness_hours: 1 },
        }),
        { credits: { default: 1 }, evidence: { CALL: 1 } },
    );
});

Deno.test({
    name:
        `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY and CHANNEL3_E2E_LOOKUP_URL)`,
    // without the URL the test reports ignored, never a silent pass
    ignore: liveSkip("channel3") || !LIVE_URL,
    fn: async () => {
        assert(LIVE_URL, "ignore gates on CHANNEL3_E2E_LOOKUP_URL");
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { url: LIVE_URL } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assert(output.product !== undefined);
        assertEquals(output.disclosure, DISCLOSURE);
        assertEquals(result.usage.credits, { default: 1 });
    },
});
