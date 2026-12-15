import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrapely#people/search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: 3 people, claim agrees, our balance stripped`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                bio_contains: ["founder"],
                location_contains: ["london"],
                min_followers: 100000,
                has_website: true,
                sort_by: "follower_count",
                sort_order: "desc",
                limit: 3,
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}people-search-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.003 },
        evidence: { RESULT: 3 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("charged_usd" in output, false);
    assertEquals("balance_usd" in output, false);
    assertEquals(output.total, 71);
});

Deno.test(`${ID} count_only: free, and needs no limit`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                bio_contains: ["founder"],
                location_contains: ["london"],
                min_followers: 1000,
                has_website: true,
                count_only: true,
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}people-count-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals((result.output as Record<string, unknown>).total, 3791);
});

Deno.test(`${ID} estimate: limit is the promise; a count is 0`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, { body: { limit: 250 } }),
        { credits: { default: 0.25 }, evidence: { RESULT: 250 } },
    );
    assertEquals(
        await estimateEndpoint(unit, { body: { count_only: true } }),
        { credits: {}, evidence: { RESULT: 0 } },
    );
});

Deno.test(`${ID}: a billed search must state its limit`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}people-search-ok.json`);
    const run = (body: Record<string, Json>) =>
        runEndpoint({ unit, input: { body }, mode: "replay", fixture });
    for (
        const bad of [
            { bio_contains: ["founder"] },
            { count_only: false },
            { limit: 0 },
            { limit: 1001 },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(() => run(bad), Error, "INVALID_INPUT");
    }
    await assertInputAccepted({
        unit,
        input: { body: { count_only: true } },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: { body: { count_only: false, limit: 5 } },
        mode: "replay",
        fixture,
    });
});
