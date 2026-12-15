import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fundable#company/search";

Deno.test("fundable#company/search (synthetic): two matches bill one search", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { name: "acme" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.1 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, Record<string, unknown>>;
    assertEquals((output.data.companies as unknown[]).length, 2);
    assertEquals(output.meta, { total_count: 2 });
});

Deno.test("fundable#company/search empty (synthetic): zero matches cost zero credits", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-empty.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { name: "zzzz-no-such-company" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { RESULT: 0 },
    });
    const output = result.output as Record<string, Record<string, unknown>>;
    assertEquals(output.data.companies, []);
    assertEquals(output.meta, { total_count: 0, page: 0, page_size: 0 });
});
