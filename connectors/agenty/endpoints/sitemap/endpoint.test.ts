import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "agenty#sitemap";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const SITEMAP = "https://scrapingsandbox.com/sitemap.xml";
const FETCH = { credits: { default: 1 }, evidence: { CALL: 1 } };

Deno.test(`${ID}: a sitemap read is one plain-fetch credit, body relayed`, async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-sitemap-ok.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: SITEMAP } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FETCH);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: a provider error is not billed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: SITEMAP } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-provider-error.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: discovery and exclusions do not change the rate; empty patterns are rejected`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                url: "https://scrapingsandbox.com",
                findSitemaps: true,
                exclusions: ["/blog/"],
            },
        }),
        FETCH,
    );
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: { url: SITEMAP, exclusions: [""] } as Record<
                    string,
                    Json
                >,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on AGENTY_API_KEY)`,
    ignore: liveSkip("agenty"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { url: SITEMAP } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const out = result.output as Record<string, Json>;
        assert(Array.isArray(out.links));
        assert(Object.keys(result.usage.credits).length > 0);
    },
});
