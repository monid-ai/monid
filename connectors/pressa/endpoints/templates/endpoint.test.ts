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

const ID = "pressa#public_templates";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} account: a field that is not on the list stays out`, async () => {
    const fixture = await loadFixture(`${FIXTURES}templates-ok.json`);
    const body = fixture.calls[0].res.body as {
        templates: Record<string, Json>[];
    };
    Object.assign(body, { usage: { plan: "pro" } });
    Object.assign(body.templates[0], { studio_url: "/studio/x" });
    const { output } = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(/usage|studio_url/.test(JSON.stringify(output)), false);
});

Deno.test(`${ID} happy: the gallery is free, and leaves out Pressa's own render address`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}templates-ok.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const { templates, ...rest } = result.output as {
        templates: Record<string, Json>[];
    };
    assertEquals(rest, {}); // render_hint is gone
    assertEquals(templates.length, 2);
    assertEquals(Object.keys(templates[0]).sort(), [
        "category",
        "colors",
        "design",
        "document",
        "page_url",
        "pairs_with",
        "preview_image_url",
        "slug",
        "summary",
        "title",
    ]);
    assertEquals(templates[0].slug, "invoice");
});

Deno.test(`${ID} provider error: the per-minute throttle is data, free, and says when to retry`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {},
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-throttled.json`),
    });

    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "rate_limit",
        message: "Too many requests right now. Retry in 24 seconds.",
        retryable: true,
        retry_after: 24,
    });
});

Deno.test(`${ID} schema gate: it takes no parameters`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () => estimateEndpoint(unit, { queryParams: { category: "invoice" } }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals((await estimateEndpoint(unit, {})).credits, {});
});

Deno.test({
    name: `${ID} live (gated on PRESSA_API_KEY)`,
    ignore: liveSkip("pressa"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {},
            mode: "live",
        });
        assertEquals(result.httpStatus, 200, JSON.stringify(result.output));
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const { templates } = result.output as {
            templates: Record<string, Json>[];
        };
        assertEquals(templates.some((t) => t.slug === "invoice"), true);
    },
});
