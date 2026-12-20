import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { estimateEndpoint, runEndpoint, testSealedUnit } from "@shared/testing";
import { fixture, OWNED, replayAll } from "../../../test-data.ts";

const INPUT = {
    body: {
        inbox_id: "7",
        subject: "Refund request",
        requester: { name: "Jane Doe", email: "jane@example.com" },
        priority: "medium",
    },
};

Deno.test("ticketdesk#create-tickets happy: created in the owned inbox", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#create-tickets"),
        input: INPUT,
        fixture: await fixture("synthetic-create-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.ticket_id, 44);
    assertEquals(out.account_id, undefined);
});

Deno.test("ticketdesk#create-tickets provider error: a 401 is data, zero usage", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#create-tickets"),
        input: INPUT,
        fixture: await fixture("synthetic-unauthorized-create-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#create-tickets: an inbox you do not own is a 404, nothing created", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#create-tickets"),
        input: { body: { ...INPUT.body, inbox_id: "8" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#create-tickets schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#create-tickets");
    const rejected: Record<string, Json>[] = [
        { ...INPUT.body, subject: "R" },
        { ...INPUT.body, subject: "   " },
        { ...INPUT.body, requester: { email: "not-an-email" } },
        // assignee and attachments name objects on the shared account
        { ...INPUT.body, user_id: 3 },
        { ...INPUT.body, priority: "critical" },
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
    assertEquals(
        await estimateEndpoint(unit, {
            body: { ...INPUT.body, subject: "Re", tags: ["refund"] },
        }),
        { credits: {}, evidence: {} },
    );
});

// No live test: it creates a real ticket. Run it deliberately with
// `deno task engine:run`.
