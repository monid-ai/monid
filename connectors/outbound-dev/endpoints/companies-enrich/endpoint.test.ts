import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "outbound-dev#companies/enrich";
const DOMAINS = ["halden-freight.example", "nobody.example"];

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("outbound-dev#companies/enrich: two domains, one company found, bill one row at $0.002", async () => {
    const result = await run("synthetic-companies-enrich.json", {
        domains: DOMAINS,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { RESULT: 1 },
    });
    // The whole answer, so a row lost, repeated or changed fails here.
    const fixture = await loadFixture(
        `${chains}synthetic-companies-enrich.json`,
    );
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("outbound-dev#companies/enrich: more matches than domains keep the cursor, and bill only the rows returned", async () => {
    const fixture = await loadFixture(
        `${chains}synthetic-companies-enrich.json`,
    );
    const page = fixture.calls[0].res.body as Record<string, Json>;
    const { unmatchedDomains: _absent, ...rest } = page;
    const body = { ...rest, pagination: { nextCursor: "c2", total: 3 } };
    fixture.calls[0].res.body = body;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { domains: ["halden-freight.example"] } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, body);
});

Deno.test("outbound-dev#companies/enrich: nothing found settles ZERO", async () => {
    const result = await run("synthetic-people-search-empty.json", {
        domains: ["nobody.example"],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("outbound-dev#companies/enrich: a refusal is zero-billed data", async () => {
    const result = await run("synthetic-validation-failed.json", {
        domains: DOMAINS,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("outbound-dev#companies/enrich estimate: one company a domain", async () => {
    const estimate = await estimateEndpoint(await testSealedUnit(ID), {
        body: { domains: DOMAINS },
    });
    assertEquals(estimate.credits, { default: 0.004 });
});

Deno.test("outbound-dev#companies/enrich: the gate rejects no domains, 101 and any search field, and passes 100", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${chains}synthetic-companies-enrich.json`,
    );
    const refused: Json[] = [
        {},
        { domains: [] },
        { domains: Array(101).fill("halden-freight.example") },
        { domains: DOMAINS, limit: 1 },
        { domains: DOMAINS, query: "logistics" },
    ];
    for (const body of refused) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { body: { domains: Array(100).fill("halden-freight.example") } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: "outbound-dev#companies/enrich live: one domain, at most one company",
    ignore: liveSkip("outbound-dev"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { domains: ["maersk.com"] } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        const output = result.output as Record<string, unknown>;
        assert(Array.isArray(output.data));
        assert((output.data as unknown[]).length <= 1);
    },
});
