import { assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "theirstack#v1/jobs/search/count";
const SEARCH = { job_title_or: ["Data Engineer"], posted_at_max_age_days: 7 };

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("theirstack#v1/jobs/search/count: a count that matches bills one credit, whatever the total", async () => {
    const result = await run("jobs-count.json", SEARCH);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, { total_jobs: 4401, total_companies: 1667 });
});

Deno.test("theirstack#v1/jobs/search/count: a count nothing matches is free", async () => {
    const result = await run("jobs-count-zero.json", SEARCH);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("theirstack#v1/jobs/search/count estimate: one credit", async () => {
    const estimate = await estimateEndpoint(await testSealedUnit(ID), {
        body: SEARCH,
    });
    assertEquals(estimate.credits, { default: 1 });
});
