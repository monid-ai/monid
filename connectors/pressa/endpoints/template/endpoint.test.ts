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

const ID = "pressa#public_templates/{slug}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: schema, sample and instructions, for free`, async () => {
    const fixture = await loadFixture(`${FIXTURES}template-ok.json`);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    body.usage = { plan: "pro" };
    Object.assign(body.template as Record<string, Json>, {
        studio_url: "/studio/x",
    });
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { slug: "classic-invoice" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the account's fields are not on the list, wherever they appear
    const recorded = (fixture.calls[0].res.body as Record<string, Json>)
        .template as Record<string, Json>;
    const { render_url, studio_url: _, ...shown } = recorded;
    assert(typeof render_url === "string");
    assertEquals(result.output, { template: shown });
});

Deno.test(`${ID} provider error: an unknown slug is a free 404 that says where to look`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { slug: "nope" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}template-not-found.json`),
    });

    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "not_found",
        message: "No public template has this slug. List the templates to " +
            "find one.",
    });
});

Deno.test(`${ID} schema gate: a slug is lowercase words and dashes`, async () => {
    const unit = await testSealedUnit(ID);
    for (const slug of ["Classic Invoice", "../usage", "invoice/render", ""]) {
        await assertRejects(
            () => estimateEndpoint(unit, { pathParams: { slug } }),
            Error,
            "INVALID_INPUT",
        );
    }
    const quoted = await estimateEndpoint(unit, {
        pathParams: { slug: "classic-invoice" },
    });
    assertEquals(quoted.credits, {});
});

Deno.test({
    name: `${ID} live (gated on PRESSA_API_KEY)`,
    ignore: liveSkip("pressa"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { slug: "invoice" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200, JSON.stringify(result.output));
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const { template } = result.output as {
            template: Record<string, Json>;
        };
        assert(template.schema !== undefined);
        assert(template.sample_data !== undefined);
    },
});
