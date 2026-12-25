import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ID = "hydrafetch#search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { body: { query: "open source vector databases", limit: 3 } };

async function replay(name: string, input: Record<string, Json> = INPUT) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    return { result, fixture };
}

Deno.test(`${ID} happy (live): one credit for a search with results`, async () => {
    const { result } = await replay("live-happy");
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID} empty (synthetic): no results, no charge`, async () => {
    const { result } = await replay("synthetic-empty", {
        body: { query: "zzqxv no such phrase anywhere" },
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});
