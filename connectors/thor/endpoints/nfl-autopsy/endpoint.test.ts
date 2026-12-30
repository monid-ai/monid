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
const ID = "thor#nfl/players/{id}/autopsy";

Deno.test("thor#nfl/players/{id}/autopsy happy (recorded): free, the record and the reasons by snaps", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}nfl-autopsy-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { id: "Travis Kelce" },
            queryParams: { market: "receiving_yards", last: 3 },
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
    assertEquals((data.clean as Record<string, unknown>).games, 1);
    assertEquals((data.results as unknown[]).length, 3);
    assertEquals((data.by_reason as Record<string, number>).extra_snaps, 2);
});

Deno.test("thor#nfl/players/{id}/autopsy: last bounds in the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}nfl-autopsy-ok.json`);
    for (
        const queryParams of [{ last: 0 }, { last: 51 }] as Record<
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
        const queryParams of [{ last: 1 }, { last: 50 }] as Record<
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

Deno.test("thor#nfl/players/{id}/autopsy provider error (recorded 401): data, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}unauthorized-nfl-autopsy.json`,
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
    name: "thor#nfl/players/{id}/autopsy live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { id: "Travis Kelce" },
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
