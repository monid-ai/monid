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
const ID = "thor#nfl/players/{id}/hit-rates";

Deno.test("thor#nfl/players/{id}/hit-rates happy (recorded): free, one window per market", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}nfl-hit-rates-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "Travis Kelce" },
            queryParams: { market: "receiving_yards", window: "last_10" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data =
        (result.output as Record<string, Record<string, unknown>[]>).data;
    assertEquals(data.length, 1);
    assertEquals(data[0].window, "last_10");
    assertEquals(data[0].overs, 7);
});

Deno.test("thor#nfl/players/{id}/hit-rates: an NBA window or market is rejected by the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}nfl-hit-rates-ok.json`);
    for (
        const queryParams of [{ window: "last_20" }, {
            market: "points",
        }] as Record<
            string,
            string | number
        >[]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { pathParams: { id: "Travis Kelce" }, queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // near-twins pass validation, network-free
    for (
        const queryParams of [{ window: "last_5" }, {
            market: "anytime_td",
        }] as Record<
            string,
            string | number
        >[]
    ) {
        await estimateEndpoint(unit, {
            pathParams: { id: "Travis Kelce" },
            queryParams,
        });
    }
});

Deno.test("thor#nfl/players/{id}/hit-rates provider error (recorded 401): data, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}unauthorized-nfl-hit-rates.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "Travis Kelce" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "thor#nfl/players/{id}/hit-rates live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { id: "Travis Kelce" },
                queryParams: { market: "receptions" },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data = (result.output as Record<string, unknown[]>).data;
        assertEquals(Array.isArray(data), true);
    },
});
