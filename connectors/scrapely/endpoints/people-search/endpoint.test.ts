import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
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
            { limit: 1, min_updated_at: "not-a-date" },
            { limit: 1, max_updated_at: "2026-1-1" },
            { limit: 1, min_updated_at: "2026-99-99T99:99:99Z" },
            { limit: 1, min_updated_at: "2026-13-01" },
            { limit: 1, max_updated_at: "2026-02-00" },
            { limit: 1, max_updated_at: "2026-01-01T24:00" },
            { limit: 1, min_updated_at: "2026-01-01T09:60:00Z" },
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

Deno.test(`${ID}: updated_at takes the vendor's ISO date forms`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const date of [
            "2026-01-01",
            "2026-01-01 09:30",
            "2026-01-01T09:30:00",
            "2026-01-01T00:00:00Z",
            "2026-01-01T00:00:00.000+02:00",
            "2026-12-31T23:59:59Z",
        ]
    ) {
        assertEquals(
            (await estimateEndpoint(unit, {
                body: { limit: 1, min_updated_at: date, max_updated_at: date },
            })).evidence,
            { RESULT: 1 },
        );
    }
});

// provider error (402, isProviderError, empty usage): provider.test.ts
Deno.test({
    name: `${ID} live (gated on SCRAPELY_API_KEY)`,
    ignore: liveSkip("scrapely"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { bio_contains: ["founder"], limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(Array.isArray(output.rows), true);
        assertEquals("balance_usd" in output, false);
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
