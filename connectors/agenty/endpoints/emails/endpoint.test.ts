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

const ID = "agenty#emails";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const urls = (n: number) =>
    Array.from({ length: n }, (_, i) => `https://scrapingsandbox.com/p${i}`);

Deno.test(`${ID}: one credit per requested page, a failed page included`, async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-emails-ok.json`);
    const body = {
        urls: [
            "https://scrapingsandbox.com/contact",
            "https://scrapingsandbox.com/team",
        ],
    };
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture,
    });
    // the team page answered 404 and found nothing; it is still charged
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { PAGE: 2 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the estimate scales with urls, 1 to 10`, async () => {
    const unit = await testSealedUnit(ID);
    for (const n of [1, 10]) {
        assertEquals(
            await estimateEndpoint(unit, { body: { urls: urls(n) } }),
            {
                credits: { default: n },
                evidence: { PAGE: n },
            },
        );
    }
    for (
        const body of [{ urls: [] }, { urls: urls(11) }, { url: urls(1)[0] }]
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
            input: { body: { urls: ["https://scrapingsandbox.com"] } },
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
