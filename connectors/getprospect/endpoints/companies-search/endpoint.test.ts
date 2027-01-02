import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "getprospect#companies/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BODY: Json = {
    "filters": { "company_industry": { "include": ["Software Development"] } },
    "per_page": 25,
};
const LIVE_BODY: Json = {
    "filters": {
        "company_industry": { "include": ["Software Development"] },
        "company_country": { "include": ["US"] },
    },
    "per_page": 25,
};

async function replay(scenario: string) {
    const fixture = await loadFixture(`${fixturesDir}${scenario}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture,
    });
    return { result, sent: fixture.calls[0].res.body };
}

Deno.test(`${ID} happy (synthetic): one credit a company returned`, async () => {
    const { result, sent } = await replay("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { search: 1 },
        evidence: { RESULT: 1 },
    });
    // what speaks of the shared workspace is taken out, the rest is relayed
    const removed = ["saved", "revealed"];
    assertEquals(
        result.output,
        JSON.parse(JSON.stringify(
            sent,
            (key, value) => removed.includes(key) ? undefined : value,
        )),
    );
});

Deno.test(`${ID} estimate: a full page`, async () => {
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), { body: BODY }),
        { credits: { search: 25 }, evidence: { RESULT: 25 } },
    );
});

Deno.test(`${ID} provider error: a refused key is a free 503`, async () => {
    const { result } = await replay("synthetic-provider-error");
    assertEquals(result.httpStatus, 503);
    assertEquals(result.providerHttpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the schema gate`, async () => {
    const unit = await testSealedUnit(ID);
    const refused: Json[] = [
        {},
        { "filters": { "person_seniority": { "include": ["VP"] } } },
        { "filters": { "lists": { "saved": "any" } } },
        { "filters": {}, "per_page": 10 },
    ];
    for (const body of refused) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
        );
    }
    const accepted: Json[] = [{
        "filters": {
            "company_technologies": {
                "include": ["3421"],
                "match_mode": "ALL",
            },
            "company_founded": { "min": 2015 },
        },
        "sort_by": "company_employee_count",
        "sort_direction": "desc",
    }];
    for (const body of accepted) await estimateEndpoint(unit, { body });
});

Deno.test({
    name: `${ID} live (gated on GETPROSPECT_API_KEY)`,
    ignore: liveSkip("getprospect"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: LIVE_BODY },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals((result.output as { success: boolean }).success, true);
        assertEquals(Object.keys(result.usage.credits), ["search"]);
    },
});
