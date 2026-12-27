import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fundable#companies";

Deno.test("fundable#companies happy (synthetic): rows are the unit; the vendor's credits_used claim wins; account fields absorbed", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { company: { ipo_status: ["private"] }, page_size: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // D27 claim-wins: meta.credits_used (2) IS usage.credits; the fold
    // (2 rows × 1 credit) agrees, so no mismatch key settles
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    // the meter and the account-level fields leave the payload; the
    // pagination keys the caller needs stay
    const output = result.output as Record<string, Record<string, unknown>>;
    assertEquals(output.meta, { total_count: 57, page: 0, page_size: 2 });
    assertEquals((output.data.companies as unknown[]).length, 2);
});

Deno.test("fundable#companies empty (synthetic): zero rows bill nothing", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-empty.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { company: { ipo_status: ["private"] }, page_size: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // the vendor's present 0 prunes to an empty claim (D27); the derived
    // fold of 0 rows draws nothing, evidence still says 0 rows
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("fundable#companies (synthetic): vendor credits win when the row count differs", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-credit-mismatch.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { page_size: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 2 },
        mismatch: { derived: { default: 2 } },
    });
});

Deno.test("fundable#companies provider error (synthetic 401): data, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { company: { ipo_status: ["private"] }, page_size: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Record<string, unknown>>).error.code,
        "INVALID_API_KEY",
    );
});

Deno.test("fundable#companies: page_size is REQUIRED and capped at 100 by the binding", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const filters = { company: { ipo_status: ["private"] } };
    const rejected: Json[] = [
        // the estimate's whole basis (D25)
        filters,
        // platform cap (upstream allows 500)
        { ...filters, page_size: 101 },
        { ...filters, page_size: 0 },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    assertEquals(
        await estimateEndpoint(unit, {
            body: { ...filters, page_size: 100 },
        }),
        { credits: { default: 100 }, evidence: { RESULT: 100 } },
    );
});

Deno.test({
    name: "fundable#companies live (gated on FUNDABLE_API_KEY)",
    ignore: liveSkip("fundable"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: { company: { ipo_status: ["private"] }, page_size: 2 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: the vendor claim is the credits truth
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        const output = result.output as Record<string, Record<string, unknown>>;
        assertEquals("credits_used" in output.meta, false);
        // shape, not amounts: the vendor envelope carries a data object
        const body = result.output as Record<string, unknown>;
        assert(
            body.data !== null && typeof body.data === "object" &&
                !Array.isArray(body.data),
            JSON.stringify(result.output),
        );
    },
});
