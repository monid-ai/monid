import { assert, assertEquals, assertRejects, equal } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "omakase#companies/emails";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const QUERY = { id: "0000000000000001", limit: 5 };

const replay = async (
    scenario: string,
    queryParams: Record<string, Json> = QUERY,
) => {
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-${scenario}.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams },
        mode: "replay",
        fixture,
    });
    return { result, body: fixture.calls[0].res.body };
};

const estimate = async (queryParams: Record<string, Json>) => {
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not do IO")),
        }),
    }).load(await testSealedUnit(ID));
    return loaded.estimate({ queryParams });
};

Deno.test(`${ID} happy (synthetic): credits_used settles, not the limit asked for`, async () => {
    const { result, body } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    assertEquals(result.output, { emails: (body as { emails: Json }).emails });
});

Deno.test(`${ID} other charge (synthetic): credits_used settles, not the number of addresses`, async () => {
    const { result, body } = await replay("other-charge");
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, { emails: (body as { emails: Json }).emails });
});

Deno.test(`${ID} no meter (synthetic, off contract): no stated charge counts nothing`, async () => {
    const { result, body } = await replay("no-meter");
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, body);
});

Deno.test(`${ID} empty (synthetic): no addresses, no credits`, async () => {
    const { result } = await replay("empty");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, { emails: [] });
});

Deno.test(`${ID} provider error (synthetic 402): zero usage, the envelope digested`, async () => {
    const { result, body } = await replay("provider-error");
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "The account does not have enough credits.",
        error_code: "insufficient_credits",
        raw: body,
    });
});

Deno.test(`${ID} gateway error (synthetic 502): a body without the envelope is kept raw`, async () => {
    const { result } = await replay("gateway-error");
    assertEquals(result.httpStatus, 502);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Omakase API error",
        raw: "Bad Gateway",
    });
});

Deno.test(`${ID}: the estimate holds the caller's limit`, async () => {
    assertEquals(await estimate({ ...QUERY, limit: 25 }), {
        credits: { default: 25 },
        evidence: { RESULT: 25 },
    });
});

Deno.test(`${ID}: the schema gate refuses bad input before the wire`, async () => {
    for (
        const bad of [
            {},
            { id: "0000000000000001" },
            { limit: 5 },
            { id: "", limit: 5 },
            { id: "000000000000001", limit: 5 },
            { id: "0000000000000001", limit: 0 },
            { id: "0000000000000001", limit: 26 },
            { id: "0000000000000001", limit: 5, type: "personal" },
            { id: "0000000000000001", limit: 5, cursor: "x" },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => replay("happy", bad),
            Error,
            "INVALID_INPUT",
            JSON.stringify(bad),
        );
    }
});

Deno.test(`${ID}: the schema gate accepts every documented form`, async () => {
    for (
        const good of [
            { id: "0000000000000001", limit: 1 },
            { id: "0000000000000001", limit: 1, type: "general" },
            { id: "0000000000000001", limit: 1, type: "department" },
        ] as Record<string, Json>[]
    ) {
        assertEquals((await estimate(good)).credits, { default: 1 });
    }
});

/** The id of a company known to have a mailbox. Many have none, so a company
 *  picked by search may return an empty, free list, which proves nothing about a
 *  charged read. Without this the test is ignored, and with an empty list it
 *  fails: a pass always means a charged read. */
const MAILBOX_COMPANY = "OMAKASE_LIVE_MAILBOX_COMPANY_ID";

Deno.test({
    name:
        `${ID} live (gated on OMAKASE_API_KEY and ${MAILBOX_COMPANY}): a charged read, charged again when repeated`,
    ignore: liveSkip("omakase") || !Deno.env.get(MAILBOX_COMPANY),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const input = {
            queryParams: { id: Deno.env.get(MAILBOX_COMPANY)!, limit: 1 },
        };
        const first = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(first.httpStatus, 200);
        // counts only from here on: a diff would print a real address
        assertEquals(
            (first.output as { emails: Json[] }).emails.length,
            1,
            "UNCONFIRMED: no address came back, so no charged read was tested",
        );
        assertEquals(first.usage, {
            credits: { default: 1 },
            evidence: { RESULT: 1 },
        });
        const second = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(second.httpStatus, 200);
        // a relay key pays for every read; a standard key fails here
        assertEquals(second.usage, first.usage);
        assert(equal(second.output, first.output), "the two reads differ");
    },
});
