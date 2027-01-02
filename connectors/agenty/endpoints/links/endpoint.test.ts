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

const ID = "agenty#links";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const RENDERED = { credits: { default: 5 }, evidence: { CALL: 1 } };

Deno.test(`${ID}: details returns one object per link beside a summary, same rate`, async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-links-details-ok.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                url: "https://scrapingsandbox.com",
                details: true,
                filter: "all",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, RENDERED);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: filter is a closed set`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: {
                    url: "https://scrapingsandbox.com",
                    filter: "nofollow",
                },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            body: { url: "https://scrapingsandbox.com", filter: "external" },
        }),
        RENDERED,
    );
});

Deno.test({
    name: `${ID} live (gated on AGENTY_API_KEY)`,
    ignore: liveSkip("agenty"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { url: "https://scrapingsandbox.com" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const out = result.output as Record<string, Json>;
        assert(Array.isArray(out.result));
        assert(Object.keys(result.usage.credits).length > 0);
    },
});
