import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * The prospek suite (fixture strategy v2): provider-level chains under
 * `fixtures/`, every one `synthetic-` with invented companies until
 * `deno task record` runs against a real key.
 */

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);

const SEARCH = "prospek#companies/search";

const run = async (id: string, input: RunInput, fixture: string) =>
    runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture: await chain(fixture),
    });

Deno.test(`${SEARCH}: bills US$0.005 per company returned`, async () => {
    const result = await run(SEARCH, {
        body: {
            activityCode: "8630504",
            state: "SP",
            city: "Campinas",
            limit: 2,
        },
    }, "synthetic-search-ok");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { RESULT: 2 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.nextCursor, "7");
    assertEquals(output.hasMore, true);
});

Deno.test(`${SEARCH}: an empty page bills nothing`, async () => {
    const result = await run(SEARCH, {
        body: { activityCode: "8630504", state: "AC", limit: 10 },
    }, "synthetic-search-empty");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, {});
});

Deno.test(`${SEARCH}: a refusal is a provider error with its code, unbilled`, async () => {
    const result = await run(SEARCH, {
        body: { activityCode: "8630504", state: "SP", limit: 10 },
    }, "synthetic-rate-limited");
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).code,
        "rate_limited",
    );
});

Deno.test(`${SEARCH}: the estimate is the requested limit`, async () => {
    const estimate = await estimateEndpoint(
        await testSealedUnit(SEARCH),
        { body: { activityCode: "8630504", state: "SP", limit: 25 } },
    );
    assertEquals(estimate, {
        credits: { default: 0.125 },
        evidence: { RESULT: 25 },
    });
});

Deno.test("prospek lookups are free", async () => {
    const count = await run("prospek#companies/count", {
        body: { activityCode: "8630504", state: "SP" },
    }, "synthetic-count-ok");
    assertEquals(count.httpStatus, 200);
    assertEquals(count.usage.credits, {});
    assertEquals((count.output as Record<string, unknown>).count, 4210);

    const codes = await run("prospek#activity-codes", {
        body: { terms: ["odontológica"] },
    }, "synthetic-activity-codes-ok");
    assertEquals(codes.httpStatus, 200);
    assertEquals(codes.usage.credits, {});
});
