import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    LIVE_INBOX_ID,
    LIVE_TICKET_ID,
    liveOwned,
    notFound,
    OWNED,
    replayAll,
    TICKET,
} from "../../../test-data.ts";

Deno.test("ticketdesk#get-tickets happy: the ticket of an owned inbox, internals stripped", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#get-tickets"),
        input: { body: TICKET },
        fixture: await fixture("synthetic-get-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.ticket_id, 42);
    assertEquals(out.subject, "Cannot log in");
    assertEquals(out.account_id, undefined);
});

Deno.test("ticketdesk#get-tickets: a foreign ticket and a missing ticket get the SAME answer", async () => {
    const unit = await testSealedUnit("ticketdesk#get-tickets");
    const input = { body: { inbox_id: "7", ticket_id: "43" } };
    const foreign = await replayAll({
        unit,
        input,
        // ticket 43 exists, but in inbox 8; nothing else is called
        fixture: await fixture("synthetic-get-ticket-foreign"),
        resources: OWNED,
    });
    const missing = await replayAll({
        unit,
        input,
        fixture: await fixture("synthetic-missing-ticket"),
        resources: OWNED,
    });
    for (const result of [foreign, missing]) {
        assertEquals(result.httpStatus, 404);
        assertEquals(result.providerHttpStatus, undefined);
        assertEquals(result.output, notFound("43"));
        assertEquals(result.usage, { credits: {}, evidence: {} });
    }
});

Deno.test("ticketdesk#get-tickets provider error: a 401 is data, zero usage", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#get-tickets"),
        input: { body: TICKET },
        fixture: await fixture("synthetic-unauthorized-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#get-tickets: an inbox you do not own is a 404, upstream untouched", async () => {
    // no fixture: any upstream call fails the test
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#get-tickets"),
        input: { body: { inbox_id: "8", ticket_id: "42" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#get-tickets schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#get-tickets");
    const rejected: Record<string, Json>[] = [
        { inbox_id: "7" },
        { inbox_id: "7", ticket_id: "0" },
        { inbox_id: "07", ticket_id: "42" },
        { inbox_id: "7", ticket_id: "42", extra: 1 },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    resources: OWNED,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // the twin clears the same validation, through the pure estimate
    assertEquals(
        await estimateEndpoint(unit, { body: TICKET }),
        { credits: {}, evidence: {} },
    );
});

Deno.test({
    name:
        "ticketdesk#get-tickets live (gated on TICKETDESK_API_KEY + TICKETDESK_E2E_INBOX_ID/TICKET_ID)",
    ignore: liveSkip("ticketdesk") || !LIVE_INBOX_ID || !LIVE_TICKET_ID,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("ticketdesk#get-tickets"),
            input: {
                body: { inbox_id: LIVE_INBOX_ID!, ticket_id: LIVE_TICKET_ID! },
            },
            mode: "live",
            resources: liveOwned(LIVE_INBOX_ID!),
        });
        assertEquals(result.httpStatus, 200);
        const out = result.output as Record<string, Json>;
        assertEquals(typeof out.subject, "string");
        assertEquals(out.account_id, undefined);
    },
});
