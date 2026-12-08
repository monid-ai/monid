import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "sosfinder#ucc/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { state: "CO", value: "Acme Holdings LLC", limit: 2 },
};

Deno.test(`${ID} happy (synthetic, real shape): one search is one lookup`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the schema gate — enums, the 1-100 limit, strictness`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const bad of <Record<string, Json>[]> [
            { state: "CO" },
            { value: "Acme" },
            { state: "CO", value: "Acme", by: "lender" },
            { state: "CO", value: "Acme", debtor_type: "person" },
            { state: "CO", value: "Acme", limit: 0 },
            { state: "CO", value: "Acme", limit: 101 },
            { state: "CO", value: "Acme", county: "Denver" },
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: bad },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on SOSFINDER_API_KEY)`,
    ignore: liveSkip("sosfinder"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: {
                    state: "CO",
                    value: "Example Bank",
                    by: "securedParty",
                    limit: 1,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assert(
            Array.isArray((result.output as { results?: unknown }).results),
            "results array present",
        );
    },
});
