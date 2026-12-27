import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "adpulselabs#sitebrief/enrich";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): flat $0.001 PER_CALL`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        queryParams: { domain: "linear.app", maxPagesPerDomain: 2 },
    };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 0.001 },
        evidence: { CALL: 1 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}website-enrich-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.domain, "linear.app");
    assertEquals(output.status, "found");
    assertEquals(output.companyName, "Linear");
    assertEquals(output.briefSource, "llms.txt");
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { domain: "example.com" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}unauthorized-domain.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { error: "unauthorized" });
});

Deno.test(`${ID} schema gate: domain required, strict keys, page cap`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}unauthorized-domain.json`);
    const invalid: Record<string, string | number | boolean>[] = [
        {},
        { domain: "" },
        { domain: "linear.app", maxPagesPerDomain: 0 },
        { domain: "linear.app", maxPagesPerDomain: 7 },
        { domain: "linear.app", unknownKey: "x" },
    ];
    for (const queryParams of invalid) {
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
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            queryParams: {
                domain: "linear.app",
                includePricing: true,
                includeLlmsTxt: true,
                includeMarkdown: true,
                includeDns: true,
                includePeople: true,
                maxPagesPerDomain: 6,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on ADPULSELABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("adpulselabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: { domain: "linear.app", maxPagesPerDomain: 2 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // Assert usage shape only; exact rates are covered in replay/estimate tests.
        assertEquals(result.usage.evidence, { CALL: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
        const output = result.output as Record<string, unknown>;
        assertEquals(output.domain, "linear.app");
        assertEquals(typeof output.companyName, "string");
    },
});
