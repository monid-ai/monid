import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "fcc-filing-alerts#filings/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { query: "STA", company: "ast-spacemobile" },
};

Deno.test(`${ID} happy: a filings page bills the flat $0.01 search`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-happy.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.apiVersion, 1);
    assertEquals(output.resource, "filings-search");
    assertEquals((output.filings as unknown[]).length, 2);
    assertEquals(output.resultCount, 2);
    assertEquals(output.truncated, false);
});

Deno.test(`${ID} empty page: a completed search still bills $0.01`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "zzqxv" } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-empty.json`),
    });

    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    assertEquals(
        ((result.output as Record<string, Json>).filings as unknown[]).length,
        0,
    );
});

Deno.test(`${ID} provider error: 401 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-unauthorized.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        apiVersion: 1,
        error: "Missing or invalid API key.",
    });
});

Deno.test(`${ID} schema gate: limit above 25 is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { query: "STA", limit: 26 },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { query: "STA", limit: 25 },
        }),
        { credits: { default: 0.01 }, evidence: { CALL: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on FCC_FILING_ALERTS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("fcc-filing-alerts"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { query: "STA", limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { CALL: 1 });
        const output = result.output as Record<string, Json>;
        assertEquals(output.resource, "filings-search");
        assertEquals(Array.isArray(output.filings), true);
        assertEquals(typeof output.resultCount, "number");
    },
});
