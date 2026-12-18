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

const ID = "agenty#redirects";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const START = "http://scrapingsandbox.com";
const FETCH = { credits: { default: 1 }, evidence: { CALL: 1 } };

Deno.test(`${ID}: a traced chain is one plain-fetch credit, body relayed`, async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-redirects-ok.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: START } },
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
        input: { body: { url: START } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-provider-error.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: only url and userAgent are accepted; browser options are not`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: { url: START, userAgent: "Mozilla/5.0" },
        }),
        FETCH,
    );
    for (
        const body of [
            { url: START, proxy: true },
            { url: START, waitFor: 1000 },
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
            input: { body: { url: START } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const out = result.output as Record<string, Json>;
        assertEquals(typeof out.finalUrl, "string");
        assert(Array.isArray(out.redirects));
        assert(Object.keys(result.usage.credits).length > 0);
    },
});
