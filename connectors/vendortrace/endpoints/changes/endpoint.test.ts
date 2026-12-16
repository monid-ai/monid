import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "vendortrace#v1/changes";
const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

/** `meta` of a settled output, for the receipt assertions. */
const metaOf = (output: Json) =>
    (output as { meta: Record<string, Json> }).meta;

Deno.test(`${ID} page (synthetic): a non-empty page settles $0.02; receipt absorbed`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-changes-page.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { vendor: "hubspot", since_days: 30 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the API's own claim (meta.usd_cost) agrees with the fold
    // (1 RESULT x $0.02), so no mismatch key settles
    assertEquals(result.usage, {
        credits: { default: 0.02 },
        evidence: { RESULT: 1 },
    });
    const meta = metaOf(result.output);
    assertEquals("credits_used" in meta, false);
    assertEquals("usd_cost" in meta, false);
    assertEquals("balance_usd" in meta, false);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    const output = result.output as Record<string, Json>;
    assertEquals(output.changes, body.changes);
    assertEquals(output.total_matches, body.total_matches);
});

Deno.test(`${ID} no history (synthetic): an untracked domain is data and settles at zero`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-changes-no-history.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "never-seen-example.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // this branch carries no balance at all: the settle hooks read every
    // receipt field optionally
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    const meta = metaOf(result.output);
    assertEquals("usd_cost" in meta, false);
    assertEquals("credits_used" in meta, false);
    // "no history" is not "no changes": the API's own note survives
    assertEquals(
        meta.note,
        (fixture.calls[0].res.body as { meta: Record<string, Json> }).meta
            .note,
    );
});

Deno.test(`${ID} provider error (synthetic 401): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the estimate is one page, the most a call can cost`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { queryParams: {} }), {
        credits: { default: 0.02 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID}: the API's limits are enforced before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-changes-page.json`,
    );
    const rejected: Record<string, Json>[] = [
        { change_type: "swapped" },
        { since_days: 0 },
        { since_days: 366 },
        { limit: 501 },
        { offset: -1 },
        { domain: "" },
        { vendor: "v".repeat(101) },
        { source: "show_hn" },
    ];
    for (const queryParams of rejected) {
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
            JSON.stringify(queryParams),
        );
    }
    const accepted: Record<string, Json>[] = [
        {},
        { domain: "example.com", since_days: 365, limit: 500 },
        { vendor: "hubspot", change_type: "added", offset: 100 },
    ];
    for (const queryParams of accepted) {
        await assertInputAccepted({
            unit,
            input: { queryParams },
            mode: "replay",
            fixture,
        });
    }
});

// Live, gated: runs only with a VendorTrace key in the environment. A page
// with rows costs $0.02, so this asserts shape, never an amount.
Deno.test({
    name: `${ID} live (gated on VENDORTRACE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("vendortrace"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        const output = result.output as Record<string, Json>;
        assert(Array.isArray(output.changes), "changes array present");
        assertEquals(typeof output.total_matches, "number");
        const meta = metaOf(result.output);
        assertEquals("credits_used" in meta, false);
        assertEquals("usd_cost" in meta, false);
        assertEquals("balance_usd" in meta, false);
    },
});
