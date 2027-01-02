import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "skael#api/enrichments/get_company";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test(`${ID}: a profile settles the 10 on Skael's receipt`, async () => {
    const result = await run("synthetic-company-found.json", {
        company_id: "DE-HRB-D2601-100001",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { CREDIT: 10 },
    });
    const profile = (result.output as { output: Record<string, unknown> })
        .output;
    assertEquals(profile.legal_name, "Musterfirma Beispiel GmbH");
});

Deno.test(`${ID}: an unknown company completes as not_found and settles ZERO`, async () => {
    const result = await run("synthetic-company-not-found.json", {
        register_type: "HRB",
        court_code: "D2601",
        register_number: "999999991",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
    const profile = (result.output as { output: Record<string, unknown> })
        .output;
    assertEquals(profile.status, "not_found");
});

Deno.test(`${ID}: a failed enrichment read as 200 is lifted to 422, zero usage`, async () => {
    const result = await run("synthetic-failed-200.json", {
        company_id: "DE-HRB-D2601-100001",
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.message, "Register answered in an unexpected form");
});

Deno.test(`${ID}: a failed enrichment read as 422 stays 422, zero usage`, async () => {
    const result = await run("synthetic-failed-422.json", {
        company_id: "DE-HRB-D2601-100001",
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Company not found in mirror",
    );
});

Deno.test(`${ID}: a submit-time validation error is zero-billed data with Skael's message`, async () => {
    const result = await run("synthetic-validation-error.json", {});
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "The company_id field is required when a register tuple is not provided.",
    );
});

Deno.test(`${ID}: a rejected key is zero-billed data`, async () => {
    const result = await run("synthetic-unauthorized.json", {
        company_id: "DE-HRB-D2601-100001",
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Unauthenticated.",
    );
});

Deno.test(`${ID} estimate: 10 credits`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { company_id: "DE-HRB-D2601-100001" },
    });
    assertEquals(usage.credits, { default: 10 });
});

Deno.test({
    name: `${ID} live: a known company settles on Skael's receipt`,
    ignore: liveSkip("skael"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { company_id: "DE-HRB-D2601-237558" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        // The live charge depends on what Skael finds; exact receipts are
        // asserted in the replay tests.
        assertEquals(typeof result.usage.evidence.CREDIT, "number");
        assertEquals(typeof result.output, "object");
    },
});
