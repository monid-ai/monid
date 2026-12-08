import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "desearch#reddit/search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const BODY = { query: "bittensor", sort: "top", timeframe: "month" };

Deno.test(`${ID} happy (recorded): array body, flat per-call fee`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.desearch.ai/desearch/reddit/search",
    );
    const result = await runEndpoint({
        unit,
        input: { body: BODY },
        mode: "replay",
        fixture: await loadFixture(`${chains}reddit-search-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.00207 },
        evidence: { CALL: 1 },
    });
    assert(Array.isArray(result.output));
});

Deno.test(`${ID} schema gate: query bounds, closed enums, strict`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}reddit-search-ok.json`);
    for (
        const body of <Json[]> [
            {},
            { query: "" },
            { query: "x".repeat(501) },
            { query: "q", sort: "hot" },
            { query: "q", timeframe: "hour" },
            { query: "q", cursor: "abc" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on DESEARCH_API_KEY)`,
    ignore: liveSkip("desearch"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { query: "bittensor" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { CALL: 1 });
    },
});
