import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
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

Deno.test(`${ID} provider error (synthetic 402): zero usage, the {error} envelope digested`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture: Fixture = {
        name: "synthetic-provider-error",
        description: "SYNTHETIC — SOSfinder's key middleware answer when the " +
            "key's credit pool is exhausted with no overage (api/main.py): " +
            "402 {error}.",
        calls: [{
            req: {
                method: "GET",
                url: "https://api.sosfinder.com/ucc/search?state=CO&value=" +
                    "Acme+Holdings+LLC&limit=2",
            },
            res: { status: 402, body: { error: "No credits remaining" } },
        }],
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "No credits remaining",
    );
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
    // the passing near-twins: every enum value and both limit bounds clear
    // the gate (proven through the pure estimate — no fixture, no IO)
    for (
        const good of <Record<string, Json>[]> [
            { state: "CO", value: "Example Bank", by: "securedParty" },
            { state: "CO", value: "20250000001", by: "fileNumber" },
            {
                state: "CO",
                value: "Doe, Jane",
                by: "debtor",
                debtor_type: "individual",
            },
            { state: "CO", value: "Acme", limit: 1, include_lapsed: true },
            { state: "CO", value: "Acme", limit: 100 },
        ]
    ) {
        assertEquals(
            await estimateEndpoint(unit, { queryParams: good }),
            { credits: { default: 1 }, evidence: { RESULT: 1 } },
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
