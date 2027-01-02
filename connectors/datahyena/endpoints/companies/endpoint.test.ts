import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "datahyena#companies";
const INPUT = { queryParams: { "search": "sales automation", "limit": 2 } };

const EMPTY = {
    queryParams: { "search": "zzqxv nonexistent widget", "limit": 2 },
};

Deno.test(`${ID} happy (live): rows are the unit, the creditsUsed claim bills, the balance is stripped`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}live-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    const output = result.output as Record<string, unknown>;
    const meta = output.meta as Record<string, unknown>;
    assertEquals("creditsUsed" in meta, false);
    assertEquals("creditsRemaining" in meta, false);
    assertEquals((output.data as unknown[]).length, 2);
});

Deno.test(`${ID} empty (live): zero rows bill nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}live-empty.json`);
    const result = await runEndpoint({
        unit,
        input: EMPTY,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID}: limit defaults to the vendor's 20 and is capped at 100`, async () => {
    const unit = await testSealedUnit(ID);
    const { limit: _limit, ...withoutLimit } = INPUT.queryParams;
    assertEquals(
        await estimateEndpoint(unit, { queryParams: withoutLimit }),
        { credits: { default: 20 }, evidence: { RESULT: 20 } },
    );
    const fixture = await loadFixture(`${fixturesDir}live-happy.json`);
    for (const limit of [0, 101]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: { ...INPUT.queryParams, limit } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test(`${ID}: until is not a companies filter, refused before any call`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    queryParams: { ...INPUT.queryParams, until: "2026-12-01" },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});
