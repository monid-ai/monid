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
const ID = "thor#nfl/players";

Deno.test("thor#nfl/players happy (recorded): free, the ids the NFL endpoints take", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}nfl-players-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "Kelce", limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const data =
        (result.output as Record<string, Record<string, unknown>[]>).data;
    assertEquals(data.length, 1);
    assertEquals(data[0].league, "nfl");
    assertEquals(data[0].position, "TE");
});

Deno.test("thor#nfl/players: limit bounds in the compiled schema", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}nfl-players-ok.json`);
    for (
        const queryParams of [{ limit: 0 }, { limit: 201 }] as Record<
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
        const queryParams of [{ limit: 1 }, { limit: 200 }] as Record<
            string,
            string | number
        >[]
    ) {
        await estimateEndpoint(unit, { queryParams });
    }
});

Deno.test("thor#nfl/players provider error (recorded 401): data, zero usage", async () => {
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
    name: "thor#nfl/players live: shape",
    ignore: liveSkip("thor"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { q: "Kelce" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const data = (result.output as Record<string, unknown[]>).data;
        assertEquals(Array.isArray(data), true);
    },
});
