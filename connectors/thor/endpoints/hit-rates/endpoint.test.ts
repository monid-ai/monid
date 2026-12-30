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
const ID = "thor#nba/players/{id}/hit-rates";

Deno.test("thor#nba/players/{id}/hit-rates happy (synthetic): free, one window per market", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-hit-rates-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "Daniel Gafford" },
            queryParams: { market: "points", window: "last_10" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data = (result.output as Record<string, Record<string, unknown>[]>)
        .data;
    assertEquals(data.length, 1);
    assertEquals(data[0].window, "last_10");
    assertEquals(data[0].games, 10);
});

Deno.test("thor#nba/players/{id}/hit-rates: an unknown window is rejected by the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-hit-rates-ok.json`,
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    pathParams: { id: "Daniel Gafford" },
                    queryParams: { market: "points", window: "last_15" },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // near-twin: a real window passes validation, network-free
    await estimateEndpoint(unit, {
        pathParams: { id: "Daniel Gafford" },
        queryParams: { market: "points", window: "last_20" },
    });
});

Deno.test({
    name: "thor#nba/players/{id}/hit-rates live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { id: "Daniel Gafford" },
                queryParams: { market: "points" },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data = (result.output as Record<string, unknown[]>).data;
        assertEquals(Array.isArray(data), true);
    },
});
