import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ID = "hydrafetch#scrape";
const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = {
    body: { url: "https://example.com", formats: ["markdown", "links"] },
};

async function replay(name: string, input: Record<string, Json> = INPUT) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    return { result, fixture };
}

Deno.test(`${ID} happy (live): two formats, still one credit`, async () => {
    const { result } = await replay("live-page-links");
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { PAGE: 1 },
    });
    const data = (result.output as { data: Record<string, Json> }).data;
    assertEquals("usage" in data, false);
});

Deno.test(`${ID} blocked page (synthetic 422): never charged`, async () => {
    const { result } = await replay("synthetic-blocked", {
        body: { url: "https://blocked.example" },
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.isProviderError, true);
});

for (const format of ["summary", "json", "brand"]) {
    Deno.test(`${ID}: the ${format} format costs extra upstream, so the binding refuses it`, async () => {
        const unit = await testSealedUnit(ID);
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: {
                        body: { url: "https://example.com", formats: [format] },
                    },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    });
}
