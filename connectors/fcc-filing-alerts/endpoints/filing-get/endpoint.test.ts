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

const ID = "fcc-filing-alerts#filings/{id}";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    pathParams: { id: "ecfs:105142891002" },
};

Deno.test(`${ID} happy: stored text bills $0.03`, async () => {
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
        credits: { default: 0.03 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.hasStoredText, true);
    assertEquals(output.billable, true);
    assertEquals(output.resultCount, 1);
    assertEquals(typeof output.documentText, "string");
});

Deno.test(`${ID} no stored text: metadata returns and the call bills zero`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "icfs:SES-STA-20261125-03122" } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}synthetic-no-text.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.hasStoredText, false);
    assertEquals(output.billable, false);
    assertEquals(output.resultCount, 0);
    assertEquals(output.documentText, "");
});

Deno.test(`${ID} stored text without billable: bills zero`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "ecfs:105142891003" } },
        mode: "replay",
        fixture: await loadFixture(
            `${fixturesDir}synthetic-text-unbilled.json`,
        ),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.hasStoredText, true);
    assertEquals(output.billable, false);
});

Deno.test(`${ID} billable without stored text: bills zero`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "ecfs:105142891004" } },
        mode: "replay",
        fixture: await loadFixture(
            `${fixturesDir}synthetic-billable-without-text.json`,
        ),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.hasStoredText, false);
    assertEquals(output.billable, true);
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
});

Deno.test(`${ID} schema gate: empty id is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () => estimateEndpoint(unit, { pathParams: { id: "" } }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: { id: "ecfs:105142891002" },
        }),
        { credits: { default: 0.03 }, evidence: { RESULT: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on FCC_FILING_ALERTS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("fcc-filing-alerts"),
    fn: async () => {
        const search = await runEndpoint({
            unit: await testSealedUnit("fcc-filing-alerts#filings/search"),
            input: { queryParams: { query: "STA", limit: 1 } },
            mode: "live",
        });
        assertEquals(
            search.isProviderError,
            false,
            JSON.stringify(search.output),
        );
        const searchOutput = search.output as Record<string, Json>;
        assertEquals(Array.isArray(searchOutput.filings), true);
        const filings = searchOutput.filings as Record<string, Json>[];
        assertEquals(
            filings.length > 0,
            true,
            "live search returned no filings to read",
        );
        const filingId = filings[0]?.id;
        assertEquals(typeof filingId, "string");
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { id: String(filingId) } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assertEquals(output.resource, "filing");
        assertEquals(typeof output.id, "string");
        assertEquals(typeof output.hasStoredText, "boolean");
        assertEquals(typeof output.billable, "boolean");
        assertEquals(typeof output.resultCount, "number");
        assertEquals(typeof output.documentText, "string");
        assertEquals(typeof result.usage.evidence.RESULT, "number");
    },
});
