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

const ID = "getprospect#email/find";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BODY: Json = {
    "data": {
        "first_name": "Emily",
        "last_name": "Carter",
        "domain": "intercom.com",
    },
};
const LIVE_BODY: Json = {
    "data": {
        "first_name": "Patrick",
        "last_name": "Collison",
        "domain": "stripe.com",
    },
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

Deno.test(`${ID} happy (synthetic): an address found is one credit`, async () => {
    const { result, sent } = await replay("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { email_find: 1 },
        evidence: { RESULT: 1 },
    });
    // the balance of Monid's account is taken out, the rest is relayed
    assertEquals(result.output, {
        ...(sent as Record<string, Json>),
        metadata: { timestamp: "2026-10-08T14:07:55.000Z" },
    });
});

Deno.test(`${ID} miss (synthetic): no address is free`, async () => {
    const { result } = await replay("synthetic-miss");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} estimate: one lookup`, async () => {
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), { body: BODY }),
        { credits: { email_find: 1 }, evidence: { RESULT: 1 } },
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
        { "data": {} },
        { "data": { "first_name": "Emily", "last_name": "Carter" } },
        { "data": { "domain": "a.com" } },
        { "data": { "first_name": "A", "domain": "a.com" } },
        { "data": { "full_name": "A B", "domain": "a.com", "phone": "1" } },
    ];
    for (const body of refused) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
        );
    }
    const accepted: Json[] = [
        { "data": { "full_name": "A B", "domain": "a.com" } },
        { "data": { "full_name": "A B", "company": "Acme" } },
        {
            "data": {
                "first_name": "Emily",
                "last_name": "Carter",
                "company": "Acme",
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
        assertEquals(Object.keys(result.usage.credits), ["email_find"]);
    },
});
