import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { estimateEndpoint, runEndpoint, testSealedUnit } from "@shared/testing";
import {
    fixture,
    notFound,
    OWNED,
    replayAll,
    TICKET,
} from "../../../test-data.ts";

Deno.test("ticketdesk#set-ticket-states happy: close as completed", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#set-ticket-states"),
        input: {
            body: { ...TICKET, state: "closed", state_reason: "completed" },
        },
        fixture: await fixture("synthetic-set-ticket-state"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.state, "closed");
    assertEquals(out.account_id, undefined);
});

Deno.test("ticketdesk#set-ticket-states: a foreign ticket and a missing ticket get the SAME answer", async () => {
    const unit = await testSealedUnit("ticketdesk#set-ticket-states");
    const input = { body: { inbox_id: "7", ticket_id: "43", state: "closed" } };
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

Deno.test("ticketdesk#set-ticket-states provider error: a 401 is data, zero usage", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#set-ticket-states"),
        input: { body: { ...TICKET, state: "closed" } },
        fixture: await fixture("synthetic-unauthorized-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#set-ticket-states: an inbox you do not own is a 404, upstream untouched", async () => {
    // no fixture: any upstream call fails the test
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#set-ticket-states"),
        input: { body: { inbox_id: "8", ticket_id: "42", state: "closed" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#set-ticket-states schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#set-ticket-states");
    const rejected: Record<string, Json>[] = [{ ...TICKET }, {
        ...TICKET,
        state: "pending",
    }, { ...TICKET, state: "closed", state_reason: "spam" }];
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
        await estimateEndpoint(unit, {
            body: { ...TICKET, state: "closed", state_reason: "duplicate" },
        }),
        { credits: {}, evidence: {} },
    );
});

// No live test: it changes a real ticket's state. Run it deliberately with `deno task engine:run`.
