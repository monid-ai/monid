import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fx = (name: string) => loadFixture(`${fixturesDir}${name}.json`);

const estimateWithoutIo = async (id: string, input: RunInput) => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not IO")),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    return await loaded.estimate(input);
};

const ID = "jobpostingsapi#v1/jobs/detail";
const HAPPY_INPUT: RunInput = {
    pathParams: { id: "j_o77mgqbdikjahoh3" },
    queryParams: { include_description: false },
};

Deno.test(`${ID} happy replay: 1 credit per resolved record`, async () => {
    assertEquals(await estimateWithoutIo(ID, HAPPY_INPUT), {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    const fixture = await fx("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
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
    await assertRejects(
        () => estimateWithoutIo(ID, { pathParams: { id: "" } }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on JOBPOSTINGSAPI_API_KEY): shape only`,
    ignore: liveSkip("jobpostingsapi"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: HAPPY_INPUT,
            mode: "live",
        });
        // a recorded id may have closed since: assert shape, not a fixed outcome
        assertEquals(typeof result.isProviderError, "boolean");
        assert(typeof result.usage === "object" && result.usage !== null);
    },
});
