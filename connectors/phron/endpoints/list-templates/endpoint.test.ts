import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

Deno.test("phron#list-templates: the upstream answer passes through, no charge per call", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#list-templates"),
        input: { body: {} },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-list-templates.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        "templates": [{ "id": "tpl-1", "name": "base" }],
    });
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#list-templates: a refusal is data and costs nothing", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#list-templates"),
        input: { body: {} },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-refused.json`),
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#list-templates: the schema gate", async () => {
    const unit = await testSealedUnit("phron#list-templates");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { extra: true } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: {} },
        mode: "replay",
    });
});

Deno.test({
    name: "phron#list-templates live (spends nothing)",
    ignore: liveSkip("phron", ["clientId", "clientSecret"]),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("phron#list-templates"),
            input: { body: {} },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
