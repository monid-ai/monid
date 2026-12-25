import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("thor: provider wire form, free at launch — no vendor meter", async () => {
    const bundle = await testBundle();
    assertEquals(
        bundle.endpoints["thor#nba/players/{id}/autopsy"].request.url,
        "https://thor-api.com/v1/nba/players/{id}/autopsy",
    );
    for (
        const id of [
            "thor#nba/players",
            "thor#nba/players/{id}/hit-rates",
            "thor#nba/players/{id}/autopsy",
            "thor#nba/autopsy",
            "thor#nba/scanner",
            "thor#nba/minutes",
            "thor#nfl/players",
            "thor#nfl/players/{id}/hit-rates",
            "thor#nfl/players/{id}/autopsy",
        ]
    ) {
        assertEquals(bundle.endpoints[id].usage.consolidate, undefined, id);
    }
});

Deno.test("thor#nba/players/{id}/autopsy happy (synthetic): free, the record and the reasons", async () => {
    const unit = await testSealedUnit("thor#nba/players/{id}/autopsy");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-autopsy-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "Daniel Gafford" },
            queryParams: { market: "points", last: 3 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data =
        (result.output as Record<string, Record<string, unknown>>).data;
    assertEquals(data.games, 3);
    assertEquals((data.clean as Record<string, unknown>).games, 2);
    assertEquals((data.results as unknown[]).length, 3);
    assertEquals((data.by_reason as Record<string, number>).extra_minutes, 1);
});

Deno.test("thor#nba/players/{id}/autopsy: last bounds in the compiled schema", async () => {
    const unit = await testSealedUnit("thor#nba/players/{id}/autopsy");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-autopsy-ok.json`,
    );
    for (const last of [0, 101]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: {
                        pathParams: { id: "Daniel Gafford" },
                        queryParams: { last },
                    },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // near-twins pass validation, network-free
    for (const last of [1, 100]) {
        await estimateEndpoint(unit, {
            pathParams: { id: "Daniel Gafford" },
            queryParams: { last },
        });
    }
});

Deno.test("thor#nba/players/{id}/autopsy provider error (recorded 401): data, zero usage", async () => {
    const unit = await testSealedUnit("thor#nba/players/{id}/autopsy");
    const fixture = await loadFixture(
        `${fixturesDir}unauthorized-autopsy.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "Daniel Gafford" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "thor#nba/players/{id}/autopsy live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit("thor#nba/players/{id}/autopsy");
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { id: "Daniel Gafford" },
                queryParams: { last: 3 },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data =
            (result.output as Record<string, Record<string, unknown>>).data;
        assertEquals(typeof data.games, "number");
    },
});
