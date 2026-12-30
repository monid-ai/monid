import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "thor#nba/scanner";

Deno.test("thor#nba/scanner happy (synthetic): free, one row per player", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-scanner-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { market: "points", date: "2026-12-16" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data = (result.output as Record<string, Record<string, unknown>[]>)
        .data;
    assertEquals(data.length, 2);
    for (const row of data) assertEquals(row.market, "points");
});

Deno.test("thor#nba/scanner: market is required by the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-scanner-ok.json`,
    );
    for (
        const queryParams of <Record<string, Json>[]> [
            { date: "2026-12-16" },
            { market: "steals", date: "2026-12-16" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // near-twin: the same call with a market passes validation, network-free
    await estimateEndpoint(unit, {
        queryParams: { market: "rebounds", date: "2026-12-16" },
    });
});

Deno.test({
    name: "thor#nba/scanner live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { market: "points" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data = (result.output as Record<string, unknown[]>).data;
        assertEquals(Array.isArray(data), true);
    },
});
