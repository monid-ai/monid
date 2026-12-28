import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
    assertEquals(result.usage.credits, {});
});
