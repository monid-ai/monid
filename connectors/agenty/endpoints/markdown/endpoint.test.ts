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

const ID = "agenty#markdown";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const PAGE = "https://scrapingsandbox.com";
const RENDERED = { credits: { default: 5 }, evidence: { CALL: 1 } };

Deno.test(`${ID}: a rendered page is one browser credit block, body relayed`, async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-markdown-ok.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: PAGE } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, RENDERED);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: a provider error is not billed`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: PAGE } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-provider-error.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the cleanup switches do not change the rate; empty tags are rejected`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                url: PAGE,
                ignoreTags: ["nav", "footer"],
                removeExternalLinks: false,
                relativeToAbsoluteLinks: false,
                removeDataImages: false,
            },
        }),
        RENDERED,
    );
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: { url: PAGE, ignoreTags: [""] } as Record<string, Json>,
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
            input: { body: { url: PAGE } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(
            typeof (result.output as Record<string, Json>).result,
            "string",
        );
        assert(Object.keys(result.usage.credits).length > 0);
    },
});
