import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
    assertEquals(data[0].id, "pl_1e450ae15ca07d1d");
});

Deno.test("thor: a 401 is data, zero usage, on every endpoint", async () => {
    const cases: [string, string, Record<string, unknown>][] = [
        ["thor#nba/players", "unauthorized.json", {}],
        ["thor#nba/autopsy", "unauthorized.json", {}],
        ["thor#nba/scanner", "unauthorized.json", {}],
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
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
    }
});
