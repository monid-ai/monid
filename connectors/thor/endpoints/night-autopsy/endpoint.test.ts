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
const ID = "thor#nba/autopsy";

Deno.test("thor#nba/autopsy happy (synthetic): free, the night's results and the summary by reason", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-night-autopsy-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                market: "points",
                date: "2026-12-14",
                reason: "blowout",
                limit: 2,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.date, "2026-12-14");
    const data = output.data as Record<string, unknown>[];
    assertEquals(data.length, 2);
    for (const row of data) assertEquals(row.reason, "blowout");
    const summary = output.summary as Record<string, Record<string, number>>;
    assertEquals(summary.blowout.results, 10);
});

Deno.test("thor#nba/autopsy: limit and calendar date bounds in the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-night-autopsy-ok.json`,
    );
    for (
        const queryParams of <Record<string, Json>[]> [
            { limit: 501 },
            { limit: 0 },
            { date: "2026-02-30" },
            { reason: "garbage_time" },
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
    // near-twins pass validation, network-free
    await estimateEndpoint(unit, { queryParams: { limit: 500 } });
    await estimateEndpoint(unit, { queryParams: { limit: 1 } });
    await estimateEndpoint(unit, { queryParams: { date: "2024-02-29" } });
});

Deno.test({
    name: "thor#nba/autopsy live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { limit: 5 } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.date, "string");
        assertEquals(Array.isArray(output.data), true);
    },
});
