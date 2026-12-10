import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fx = (name: string) => loadFixture(`${fixturesDir}${name}.json`);

const ID = "jobpostingsapi#v1/jobs/detail";
const HAPPY_INPUT: RunInput = {
    pathParams: { id: "j_o77mgqbdikjahoh3" },
    queryParams: { include_description: false },
};

Deno.test(`${ID} happy replay: 1 credit per resolved record`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, HAPPY_INPUT), {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    const fixture = await fx("happy");
    const result = await runEndpoint({
        unit,
        input: HAPPY_INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} synthetic-empty replay: no resolved record settles zero credits`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { id: "j_empty_000000" } },
        mode: "replay",
        fixture: await fx("synthetic-empty"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider error (404 job_not_found): zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { id: "j_nonexistent_000000" } },
        mode: "replay",
        fixture: await fx("provider-error"),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.error_code, "job_not_found");
});

Deno.test(`${ID}: schema gate — empty id rejected`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () => estimateEndpoint(unit, { pathParams: { id: "" } }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name:
        `${ID} live (gated on JOBPOSTINGSAPI_API_KEY): resolved record shape or 404 job_not_found if delisted`,
    ignore: liveSkip("jobpostingsapi"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: HAPPY_INPUT,
            mode: "live",
        });
        const output = result.output as Record<string, Json>;
        if (!result.isProviderError) {
            assertEquals(result.httpStatus, 200);
            const data = output.data as Record<string, Json>;
            assert(typeof data === "object" && data !== null);
            assert(typeof data.id === "string" && data.id.length > 0);
            assertEquals(result.usage, {
                credits: { default: 1 },
                evidence: { RESULT: 1 },
            });
        } else {
            assertEquals(result.httpStatus, 404);
            assertEquals(output.error_code, "job_not_found");
            assertEquals(result.usage, { credits: {}, evidence: {} });
        }
    },
});
