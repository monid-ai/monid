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

const ID = "agenty#content";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const PAGE = "https://scrapingsandbox.com";
const RENDERED = { credits: { default: 5 }, evidence: { CALL: 1 } };

Deno.test(`${ID}: a rendered page is one browser credit block, body relayed`, async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-content-ok.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: PAGE, waitFor: ".product-card" } },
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

Deno.test(`${ID}: browser options do not change the rate; bad ones are rejected`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                url: PAGE,
                proxy: "us",
                viewport: { width: 1280, height: 800 },
                goToOptions: { timeout: 30000, waitUntil: "networkidle2" },
            },
        }),
        RENDERED,
    );
    for (
        const body of [
            { url: PAGE, proxy: "usa" },
            { url: PAGE, goToOptions: { timeout: 50 } },
            { url: PAGE, waitFor: -1 },
        ]
    ) {
        await assertRejects(
            () =>
                estimateEndpoint(unit, {
                    body: body as unknown as Record<string, Json>,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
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
        const out = result.output as Record<string, Json>;
        assertEquals(typeof out.result, "string");
        assert(Object.keys(result.usage.credits).length > 0);
    },
});
