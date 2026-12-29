import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "pressa#public_templates/{slug}/render";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const SLUG = "classic-invoice";

const replay = async (name: string) => {
    const fixture = await loadFixture(`${FIXTURES}${name}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { slug: SLUG },
            body: fixture.calls[0].req.body as Json,
        },
        mode: "replay",
        fixture,
    });
    return {
        result,
        recorded: fixture.calls[0].res.body as Record<string, Json>,
    };
};

Deno.test(`${ID} happy: JSON in, one document out`, async () => {
    const { result, recorded } = await replay("synthetic-render-ok");

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assert("usage" in recorded && "studio_url" in recorded);
    assertEquals(result.output, {
        job_id: recorded.job_id,
        pdf_url: recorded.pdf_url,
        expires_at: recorded.expires_at,
        pages: 1,
        compilation_time_ms: recorded.compilation_time_ms,
        assets_count: 0,
    });
});

Deno.test(`${ID} provider error: data that does not fit is free, and every wrong field is named`, async () => {
    const { result, recorded } = await replay("synthetic-render-invalid-data");

    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "schema_validation_failed",
        message: "Provided data does not match the template schema.",
        missing_fields: recorded.missing_fields,
        type_errors: [{
            field: "items[0].quantity",
            expected: "number",
            got: "string",
        }],
    });
});

Deno.test(`${ID} schema gate: data is an object, and a colour is a name`, async () => {
    const unit = await testSealedUnit(ID);
    const pathParams = { slug: SLUG };
    for (
        const body of [
            {},
            { data: "Acme Inc." },
            { data: [] },
            { data: {}, color: "" },
            { data: {}, latex: "\\documentclass{article}" },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, { pathParams, body }),
            Error,
            "INVALID_INPUT",
        );
    }
    const quoted = await estimateEndpoint(unit, {
        pathParams,
        body: { data: { currency: "USD", items: [] }, color: "navy" },
    });
    assertEquals(quoted.credits, { default: 1 });
});

Deno.test({
    name: `${ID} live (gated on PRESSA_API_KEY)`,
    ignore: liveSkip("pressa"),
    fn: async () => {
        const template = await runEndpoint({
            unit: await testSealedUnit("pressa#public_templates/{slug}"),
            input: { pathParams: { slug: SLUG } },
            mode: "live",
        });
        const { sample_data } =
            (template.output as { template: Record<string, Json> }).template;
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { slug: SLUG }, body: { data: sample_data } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200, JSON.stringify(result.output));
        const output = result.output as Record<string, Json>;
        assert(String(output.pdf_url).startsWith("https://"));
        assertEquals("usage" in output, false);
    },
});
