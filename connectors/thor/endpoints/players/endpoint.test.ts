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

Deno.test("thor#nba/players happy (synthetic): free, ids for the other endpoints", async () => {
    const unit = await testSealedUnit("thor#nba/players");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-players-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "gafford" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data =
        (result.output as Record<string, Record<string, unknown>[]>).data;
    assertEquals(data.length, 1);
    assertEquals(data[0].id, "pl_1e450ae15ca07d1d");
});

Deno.test("thor#nba/players: limit bounds in the compiled schema", async () => {
    const unit = await testSealedUnit("thor#nba/players");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-players-ok.json`,
    );
    for (const limit of [0, 201]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: { q: "gafford", limit } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // near-twins pass validation, network-free
    for (const limit of [1, 200]) {
        await estimateEndpoint(unit, { queryParams: { q: "gafford", limit } });
    }
});

Deno.test({
    name: "thor#nba/players live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit("thor#nba/players");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { q: "gafford" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data = (result.output as Record<string, unknown[]>).data;
        assertEquals(Array.isArray(data), true);
    },
});

Deno.test("thor: a 401 is data, zero usage, on every endpoint", async () => {
    const cases: [string, string, Record<string, unknown>][] = [
        ["thor#nba/players", "unauthorized.json", {}],
        // one shared chain serves both market-scoped endpoints
        ["thor#nba/autopsy", "unauthorized-market.json", {
            queryParams: { market: "points" },
        }],
        ["thor#nba/scanner", "unauthorized-market.json", {
            queryParams: { market: "points" },
        }],
        ["thor#nba/players/{id}/hit-rates", "unauthorized-hit-rates.json", {
            pathParams: { id: "Daniel Gafford" },
        }],
    ];
    for (const [id, file, input] of cases) {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(`${fixturesDir}${file}`);
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 401, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
    }
});
