import { assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "theirstack#v1/companies/search/count";
const SEARCH = { company_technology_slug_or: ["snowflake"] };

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("theirstack#v1/companies/search/count: a count that matches bills one credit, whatever the total", async () => {
    const result = await run("companies-count.json", SEARCH);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test("theirstack#v1/companies/search/count: a count nothing matches is free", async () => {
    const result = await run("companies-count-zero.json", SEARCH);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});
