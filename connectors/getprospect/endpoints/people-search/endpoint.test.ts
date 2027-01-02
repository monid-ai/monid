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

const ID = "getprospect#people/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BODY: Json = {
    "filters": {
        "person_job_title": { "include": ["Product Marketing Manager"] },
    },
    "per_page": 25,
};
const LIVE_BODY: Json = {
    "filters": { "company": { "domain": { "include": ["stripe.com"] } } },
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

Deno.test(`${ID} happy (synthetic): one credit a person returned`, async () => {
    const { result, sent } = await replay("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { search: 1 },
        evidence: { RESULT: 1 },
    });
    // what speaks of the shared workspace is taken out, the rest is relayed
    const removed = ["saved", "revealed", "address", "mobile_phone"];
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
        { "filters": {}, "enrich_email": true },
        { "filters": {}, "enrich_phone": true },
        { "filters": {}, "per_page": 30 },
        { "filters": { "lists": { "saved": "any" } } },
        { "filters": { "person_seniority": { "include": ["Boss"] } } },
        { "filters": {}, "sort_by": "person_saved_at" },
        { "filters": { "company_technologies": { "include": ["WordPress"] } } },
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
            "person_location": {
                "include": ["Europe"],
                "exclude": ["Germany"],
            },
            "company_headcount_range": ["11-50"],
            "company_country": { "include": ["US"], "headquarters_only": true },
            "max_person_per_company": 2,
        },
        "per_page": 100,
        "sort_by": "person_seniority",
    }, {
        "filters": {
            "person_job_title": {
                "boolean_search": "(CEO OR CTO) AND !Intern",
            },
            "contact_details": { "email": { "status": ["valid"] } },
        },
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
