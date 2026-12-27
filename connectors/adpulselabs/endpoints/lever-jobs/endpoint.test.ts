import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "adpulselabs#lever/jobs";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): flat $0.0005 PER_CALL`, async () => {
    const unit = await testSealedUnit(ID);
    const input = { queryParams: { company: "palantir", maxItems: 2 } };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}lever-jobs-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.count, 2);
    const items = output.items as Record<string, unknown>[];
    assertEquals(items.length, 2);
    assertEquals(items[0].ats, "lever");
    assertEquals(items[0].companySlug, "palantir");
    assertEquals(typeof items[0].title, "string");
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { company: "example.com" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}unauthorized-company.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { error: "unauthorized" });
});

Deno.test(`${ID} schema gate: strict keys and bounds`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}unauthorized-company.json`);
    const invalid: Record<string, string | number | boolean>[] = [
        { company: "" },
        { company: "palantir", boardRegion: "mars" },
        { company: "palantir", maxItems: 0 },
        { company: "palantir", maxItems: 501 },
        { company: "palantir", minSalaryUsd: -1 },
        { company: "palantir", unknownKey: "x" },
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
                searchAllCompanies: true,
                boardRegion: "eu",
                titleKeywords: "engineer",
                hasEquity: true,
                ycOnly: true,
                remoteOnly: true,
                maxItems: 500,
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
            input: { queryParams: { company: "palantir", maxItems: 1 } },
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
        const items = (result.output as Record<string, unknown>)
            .items as Record<string, unknown>[];
        assert(Array.isArray(items) && items.length > 0);
        assertEquals(items[0].ats, "lever");
    },
});
