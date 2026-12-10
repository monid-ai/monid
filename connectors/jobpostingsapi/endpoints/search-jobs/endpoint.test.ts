import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fx = (name: string) => loadFixture(`${fixturesDir}${name}.json`);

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
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, HAPPY_INPUT), {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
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
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: promises the caller-stated limit`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, { queryParams: { q: "go", limit: 25 } }),
        {
            credits: { default: 25 },
            evidence: { RESULT: 25 },
        },
    );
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
        input: { queryParams: { posted_since: "20260230", limit: 2 } },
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

Deno.test(`${ID}: schema gate — documented filters pass, missing/bad pagination and unknown fields rejected`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await fx("happy");
    const run = (queryParams: Record<string, Json>) =>
        runEndpoint({ unit, input: { queryParams }, mode: "replay", fixture });

    const bads: Array<Record<string, Json>> = [
        { q: "engineer" },
        { limit: 0 },
        { limit: 101 },
        { limit: 2, page: 0 },
        { limit: 2, page: 1.5 },
        { limit: 2, unknown_param: "x" },
    ];
    for (const bad of bads) {
        await assertRejects(() => run(bad), Error, "INVALID_INPUT");
    }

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
            limit: 10,
        },
    ];
    for (const good of goods) {
        await assertInputAccepted({
            unit,
            input: { queryParams: good },
            mode: "replay",
            fixture,
        });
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
        const items = output.data as Array<Record<string, Json>>;
        if (items.length > 0) {
            assert(typeof items[0].id === "string" && items[0].id.length > 0);
        }
        const delivered = items.length;
        assertEquals(result.usage, {
            credits: delivered > 0 ? { default: delivered } : {},
            evidence: { RESULT: delivered },
        });
    },
});
