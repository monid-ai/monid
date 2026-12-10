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

const ID = "jobpostingsapi#v1/jobs/search";
const HAPPY_INPUT: RunInput = {
    queryParams: {
        q: "software engineer",
        country: "US",
        include_description: false,
        limit: 2,
    },
};

Deno.test(`${ID} happy replay: 1 JobPostings credit per returned job (2 jobs = 2 credits)`, async () => {
    // pricing verified 2026-12-10: https://jobpostingsapi.com/pricing
    assertEquals(await estimateWithoutIo(ID, HAPPY_INPUT), {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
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
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: defaults to the vendor limit of 20 when limit is omitted`, async () => {
    assertEquals(await estimateWithoutIo(ID, { queryParams: { q: "go" } }), {
        credits: { default: 20 },
        evidence: { RESULT: 20 },
    });
});

Deno.test(`${ID} empty replay: data [] settles zero credits`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                q: "xyznonexistentjobtitle999111",
                country: "US",
                limit: 2,
            },
        },
        mode: "replay",
        fixture: await fx("empty"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider error (422): zero usage & structured digest`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { posted_since: "20260230" } },
        mode: "replay",
        fixture: await fx("provider-error"),
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assert(typeof out.message === "string" && out.message.length > 0);
    assertEquals(out.error_code, "invalid_parameter");
});

Deno.test(`${ID}: schema gate — documented filters pass, bad pagination/unknown fields rejected`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await fx("happy");
    const run = (queryParams: Record<string, Json>) =>
        runEndpoint({ unit, input: { queryParams }, mode: "replay", fixture });

    const bads: Array<Record<string, Json>> = [
        { limit: 0 },
        { limit: 101 },
        { page: 0 },
        { page: 1.5 },
        { unknown_param: "x" },
    ];
    for (const bad of bads) {
        await assertRejects(() => run(bad), Error, "INVALID_INPUT");
    }

    // near twins of the rejected inputs pass the gate and fail later, at
    // replay URL matching — proving validation let them through
    const goods: Array<Record<string, Json>> = [
        { q: "engineer", remote: true, page: 1, limit: 10 },
        {
            title: "staff engineer",
            state: "CA",
            experience_level: "senior",
            category: "engineering",
            skill: "typescript",
            has_salary: true,
            posted_after: "2026-12-01",
            employment_type: "full-time",
        },
    ];
    for (const good of goods) {
        const err = await assertRejects(() => run(good), Error);
        assertEquals(err.message.includes("INVALID_INPUT"), false, err.message);
    }
});

Deno.test({
    name:
        `${ID} live (gated on JOBPOSTINGSAPI_API_KEY): response shape, not fixed counts`,
    ignore: liveSkip("jobpostingsapi"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { q: "engineer", limit: 2 } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const output = result.output as Record<string, Json>;
        assert(Array.isArray(output.data));
        const credits = result.usage.credits as Record<string, number>;
        const delivered = (output.data as Json[]).length;
        assertEquals(credits.default ?? 0, delivered);
        assertEquals(typeof (result.usage.evidence.RESULT ?? 0), "number");
    },
});
