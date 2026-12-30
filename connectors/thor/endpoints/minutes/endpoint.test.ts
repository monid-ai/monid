import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "thor#nba/minutes";

Deno.test("thor#nba/minutes happy (recorded): free, one forecast per player", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}minutes-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { date: "2026-12-23" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data =
        (result.output as Record<string, Record<string, unknown>[]>).data;
    assertEquals(data.length, 2);
    assertEquals(data[0].name, "Naz Reid");
    assertEquals(data[0].expected_minutes, 36.1);
    assertEquals(data[0].minutes_risk, "medium");
});

Deno.test("thor#nba/minutes: a date in another format is rejected by the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}minutes-ok.json`);
    for (
        const queryParams of [{ date: "12/23/2026" }, {
            team_id: "",
        }] as Record<
            string,
            string | number
        >[]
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
    for (
        const queryParams of [{ date: "2026-12-23" }, {}] as Record<
            string,
            string | number
        >[]
    ) {
        await estimateEndpoint(unit, { queryParams });
    }
});

Deno.test("thor#nba/minutes provider error (recorded 401): data, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: {} },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "thor#nba/minutes live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: {} },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data = (result.output as Record<string, unknown[]>).data;
        assertEquals(Array.isArray(data), true);
    },
});
