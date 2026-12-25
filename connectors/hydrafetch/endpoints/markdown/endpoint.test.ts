import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ID = "hydrafetch#markdown";
const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { body: { url: "https://example.com", maxAge: 0 } };

async function replay(name: string, input: Record<string, Json> = INPUT) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    return { result, fixture };
}

Deno.test(`${ID} happy (live): one page, one credit, balance stripped`, async () => {
    const { result } = await replay("live-page");
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { PAGE: 1 },
    });
    const data = (result.output as { data: Record<string, Json> }).data;
    assertEquals("usage" in data, false);
});

Deno.test(`${ID} provider error (live 400): zero usage`, async () => {
    const { result } = await replay("live-invalid-url", {
        body: { url: "not a url at all" },
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.isProviderError, true);
});

Deno.test(`${ID} slow page (synthetic 202): polls the job through a 503 and bills its receipt`, async () => {
    const { result } = await replay("synthetic-job-completed");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { PAGE: 1 },
    });
    const data = (result.output as { data: Record<string, Json> }).data;
    assertEquals(typeof data.markdown, "string");
    assertEquals("usage" in data, false);
});

Deno.test(`${ID} slow page that fails (synthetic 202): the job's error, never charged`, async () => {
    const { result } = await replay("synthetic-job-failed");
    assertEquals(result.httpStatus, 422);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.isProviderError, true);
});
