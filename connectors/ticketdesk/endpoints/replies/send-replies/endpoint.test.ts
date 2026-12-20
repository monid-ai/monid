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

// RATE: $0.01 per reply sent (Ticketdesk's price for Monid, the PR's rate
// card); every other ticketdesk endpoint is free.
Deno.test("ticketdesk#send-replies happy: $0.01, authored as the inbox's AI", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: {
            body: { ...TICKET, content: "Your account is unlocked now." },
        },
        fixture: await fixture("synthetic-send-reply"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    const out = result.output as Record<string, Json>;
    assertEquals(out.type, "reply");
    assertEquals(out.idempotency_key, undefined);
    assertEquals(out.account_id, undefined);
});

Deno.test("ticketdesk#send-replies: a reply rejected upstream is free", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: { body: { ...TICKET, content: "Hello" } },
        fixture: await fixture("synthetic-send-reply-rejected"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#send-replies: a foreign ticket and a missing ticket get the SAME answer", async () => {
    const unit = await testSealedUnit("ticketdesk#send-replies");
    const input = {
        body: { inbox_id: "7", ticket_id: "43", content: "Hello" },
    };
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

Deno.test("ticketdesk#send-replies provider error: a 401 is data, zero usage", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: { body: { ...TICKET, content: "Hello" } },
        fixture: await fixture("synthetic-unauthorized-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#send-replies: an inbox you do not own is a 404, upstream untouched", async () => {
    // no fixture: any upstream call fails the test
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: { body: { inbox_id: "8", ticket_id: "42", content: "Hello" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#send-replies schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#send-replies");
    const rejected: Record<string, Json>[] = [{ ...TICKET }, {
        ...TICKET,
        content: "   ",
    }, { ...TICKET, content: "x".repeat(20001) }];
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
            body: { ...TICKET, content: "x".repeat(20000) },
        }),
        { credits: { default: 0.01 }, evidence: { CALL: 1 } },
    );
});

// No live test: it emails a real customer and bills $0.01. Run it deliberately with `deno task engine:run`.
