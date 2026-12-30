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

const ID = "findspacemobile#fcc-filing";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { id: "ast:icfs:SAT-STA-20260605-00230" },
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
        input: { queryParams: { id: "ast:icfs:SES-STA-20261125-03122" } },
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
        () => estimateEndpoint(unit, { queryParams: { id: "" } }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { id: "ast:icfs:SAT-STA-20260605-00230" },
        }),
        { credits: { default: 0.03 }, evidence: { RESULT: 1 } },
    );
});

Deno.test({
    name: `${ID} live (gated on FINDSPACEMOBILE_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("findspacemobile"),
    fn: async () => {
        const search = await runEndpoint({
            unit: await testSealedUnit("findspacemobile#fcc-filings"),
            input: { queryParams: { query: "STA", limit: 1 } },
            mode: "live",
        });
        const filings = (search.output as Record<string, Json>)
            .filings as Record<string, Json>[];
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { id: String(filings[0].id) } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.evidence.RESULT, "number");
    },
});
