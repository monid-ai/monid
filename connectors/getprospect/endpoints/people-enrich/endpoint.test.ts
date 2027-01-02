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

const ID = "getprospect#people/enrich";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BODY: Json = {
    "data": {
        "linkedin_url": "https://www.linkedin.com/in/emily-carter-sample/",
    },
};
const LIVE_BODY: Json = {
    "data": { "linkedin_url": "https://www.linkedin.com/in/williamhgates/" },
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

Deno.test(`${ID} happy (synthetic): a person matched is one credit`, async () => {
    const { result, sent } = await replay("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { person: 1 },
        evidence: { RESULT: 1 },
    });
    // what speaks of the shared workspace is taken out, the rest is relayed
    const removed = ["saved", "revealed", "mobile_phone"];
    assertEquals(
        result.output,
        JSON.parse(JSON.stringify(
            sent,
            (key, value) => removed.includes(key) ? undefined : value,
        )),
    );
});

Deno.test(`${ID} estimate: one lookup`, async () => {
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), { body: BODY }),
        { credits: { person: 1 }, evidence: { RESULT: 1 } },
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
    const refused: Json[] = [{}, { "data": {} }, {
        "data": { "first_name": "Emily", "last_name": "Carter" },
    }, {
        "data": {
            "linkedin_url": "https://www.linkedin.com/in/emily-carter-sample/",
        },
        "enrich_phone": true,
    }, {
        "data": {
            "linkedin_url": "https://www.linkedin.com/in/emily-carter-sample/",
            "name": "x",
        },
    }];
    for (const body of refused) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
        );
    }
    const accepted: Json[] = [
        { "data": { "linkedin_id": 123 } },
        { "data": { "id": "64f1a2b3c4d5e6f7a8b9c0d1" } },
        { "data": { "email": "a@b.com" }, "enrich_email": false },
        {
            "data": {
                "first_name": "Emily",
                "last_name": "Carter",
                "company_domain": "a.com",
            },
        },
        {
            "data": {
                "first_name": "Emily",
                "last_name": "Carter",
                "company_name": "Acme",
            },
        },
    ];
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
        assertEquals(Object.keys(result.usage.credits), ["person"]);
    },
});
