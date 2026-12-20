import { assert, assertEquals, assertRejects } from "@std/assert";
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

Deno.test("ticketdesk#ticket-activities happy: anchor read, then the conversation", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#ticket-activities"),
        input: { body: TICKET },
        fixture: await fixture("synthetic-ticket-activities"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const rows = (result.output as Record<string, Json>).result as Record<
        string,
        Json
    >[];
    assertEquals(rows.map((row) => row.activity_id), [1, 2]);
    assertEquals(rows[0].account_id, undefined);
});

Deno.test("ticketdesk#ticket-activities: a foreign ticket and a missing ticket get the SAME answer", async () => {
    const unit = await testSealedUnit("ticketdesk#ticket-activities");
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

Deno.test("ticketdesk#ticket-activities provider error: a 401 is data, zero usage", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#ticket-activities"),
        input: { body: TICKET },
        fixture: await fixture("synthetic-unauthorized-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#ticket-activities: an inbox you do not own is a 404, upstream untouched", async () => {
    // no fixture: any upstream call fails the test
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#ticket-activities"),
        input: { body: { inbox_id: "8", ticket_id: "42" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#ticket-activities schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#ticket-activities");
    const rejected: Record<string, Json>[] = [{ ticket_id: "42" }, {
        inbox_id: "7",
        ticket_id: "-1",
    }, { inbox_id: "7", ticket_id: "42", limit: 5 }];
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
        "ticketdesk#ticket-activities live (gated on TICKETDESK_API_KEY + TICKETDESK_E2E_INBOX_ID/TICKET_ID)",
    ignore: liveSkip("ticketdesk") || !LIVE_INBOX_ID || !LIVE_TICKET_ID,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("ticketdesk#ticket-activities"),
            input: {
                body: { inbox_id: LIVE_INBOX_ID!, ticket_id: LIVE_TICKET_ID! },
            },
            mode: "live",
            resources: liveOwned(LIVE_INBOX_ID!),
        });
        assertEquals(result.httpStatus, 200);
        assert(Array.isArray((result.output as Record<string, Json>).result));
    },
});
