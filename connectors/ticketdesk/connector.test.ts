import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * THE ticketdesk suite. Chains are SYNTHETIC, shaped from the Ticketdesk
 * API source (apps/api controllers and services). Ownership is the
 * fixture's story: `OWNED` seeds the reader with inbox 7; inbox 8 and its
 * tickets exist upstream on the shared account but belong to someone
 * else.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const fixture = (name: string) => loadFixture(`${HERE}fixtures/${name}.json`);

const OWNED: OwnedResource[] = [{
    resource: "ticketdesk/inbox",
    externalId: "7",
    data: {
        email: "acme-support@e.ticketdesk.ai",
        name: "Acme Support",
        externalRefs: { agent: "11" },
    },
    syncedAt: "2026-12-20T00:00:00.000Z",
}];

const TICKET = { inbox_id: "7", ticket_id: "42" };

// ---------------------------------------------------------------------------
// provision-inboxes: the 3-call saga
// ---------------------------------------------------------------------------

Deno.test("ticketdesk provision: agent, AI replies, inbox; seed and stripped output", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: {
            body: {
                name: "Acme Support",
                alias: "acme-support",
                prefix: "ACME",
            },
        },
        mode: "replay",
        fixture: await fixture("synthetic-provision-happy"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, {});
    const seed = result.resources?.provisions?.[0];
    assert(seed !== undefined, "expected a provision seed");
    assertEquals(seed.resource, "ticketdesk/inbox");
    assertEquals(seed.externalId, "7");
    assertEquals(seed.identifier, "acme-support@e.ticketdesk.ai");
    assertEquals(seed.data, {
        email: "acme-support@e.ticketdesk.ai",
        name: "Acme Support",
        externalRefs: { agent: "11" },
    });
    const out = result.output as Record<string, Json>;
    assertEquals(out.inbox_id, 7);
    assertEquals(out.ai_replies, true);
    assertEquals(out.account_id, undefined); // the shared account stays hidden
});

Deno.test("ticketdesk provision: a taken alias deletes the new agent, no seed", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: { body: { name: "Acme Support", alias: "acme-support" } },
        mode: "replay",
        // the chain ENDS with DELETE /v1/agents/11: replay fails if the
        // cleanup call is missing
        fixture: await fixture("synthetic-provision-alias-taken"),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage.credits, {});
    assertEquals(result.resources, undefined);
});

Deno.test("ticketdesk provision: an agent-limit 402 fails fast, nothing else called", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: { body: { name: "Acme Support", alias: "acme-support" } },
        mode: "replay",
        fixture: await fixture("synthetic-provision-agent-limit"),
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.resources, undefined);
});

// ---------------------------------------------------------------------------
// inbox listing and release: no upstream reads of the pooled account
// ---------------------------------------------------------------------------

Deno.test("ticketdesk list-inboxes: served from the ownership window only", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-inboxes"),
        input: {},
        mode: "replay",
        // no fixture: zero upstream calls
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, [{
        inbox_id: "7",
        email: "acme-support@e.ticketdesk.ai",
        name: "Acme Support",
        synced_at: "2026-12-20T00:00:00.000Z",
    }]);
});

Deno.test("ticketdesk release-inboxes: local ack + the RELEASES settle mark", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#release-inboxes"),
        input: { body: { inbox_id: "7" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.resources?.releases, [{
        resource: "ticketdesk/inbox",
        externalId: "7",
    }]);
});

Deno.test("ticketdesk release-inboxes: a foreign inbox is a uniform 404, no release", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#release-inboxes"),
        input: { body: { inbox_id: "8" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.resources, undefined);
});

// ---------------------------------------------------------------------------
// tickets: gate + pair check
// ---------------------------------------------------------------------------

Deno.test("ticketdesk list-tickets: rows of another inbox never leave", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "7" } },
        mode: "replay",
        fixture: await fixture("synthetic-list-tickets"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    const out = result.output as Record<string, Json>;
    const rows = out.result as Record<string, Json>[];
    assertEquals(rows.map((row) => row.ticket_id), [42]);
    assertEquals(out.returned, 1);
    assertEquals(out.total, 1); // the upstream total no longer applies
    assertEquals(rows[0].account_id, undefined);
});

Deno.test("ticketdesk list-tickets: upstream's empty 404 is an empty page", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "7", state: "closed" } },
        mode: "replay",
        fixture: await fixture("synthetic-list-tickets-empty"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals((result.output as Record<string, Json>).result, []);
});

Deno.test("ticketdesk list-tickets: unlisted query keys are refused (no joinOperator / filters)", async () => {
    const extras: Record<string, Json>[] = [
        { joinOperator: "or" },
        { filters: "[]" },
    ];
    for (const extra of extras) {
        const result = await runEndpoint({
            unit: await testSealedUnit("ticketdesk#list-tickets"),
            input: { queryParams: { inbox_id: "7", ...extra } },
            mode: "replay",
            resources: OWNED,
        }).catch((error) => error);
        assert(
            result instanceof Error ||
                (result as { httpStatus: number }).httpStatus >= 400,
            "an unlisted query key must never reach the wire",
        );
    }
});

Deno.test("ticketdesk list-tickets: an inbox you do not own is a 404, upstream untouched", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "8" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage.credits, {});
});

Deno.test("ticketdesk get-tickets: a ticket in the owned inbox", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#get-tickets"),
        input: { body: TICKET },
        mode: "replay",
        fixture: await fixture("synthetic-get-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    const out = result.output as Record<string, Json>;
    assertEquals(out.ticket_id, 42);
    assertEquals(out.account_id, undefined);
});

Deno.test("ticketdesk get-tickets: a ticket of another inbox fails the pair check", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#get-tickets"),
        input: { body: { inbox_id: "7", ticket_id: "43" } },
        mode: "replay",
        fixture: await fixture("synthetic-get-ticket-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(
        (result.output as Record<string, Json>).code,
        "ticket_not_found",
    );
    // nothing of the foreign ticket leaks
    assertEquals((result.output as Record<string, Json>).subject, undefined);
});

Deno.test("ticketdesk ticket-activities: anchor, then the conversation", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#ticket-activities"),
        input: { body: TICKET },
        mode: "replay",
        fixture: await fixture("synthetic-ticket-activities"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    const rows = (result.output as Record<string, Json>).result as Json[];
    assertEquals(rows.length, 2);
});

Deno.test("ticketdesk ticket-activities: a foreign ticket never reads activities", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#ticket-activities"),
        input: { body: { inbox_id: "7", ticket_id: "43" } },
        mode: "replay",
        // ONE call in the chain: an activities read would exhaust replay
        fixture: await fixture("synthetic-get-ticket-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
});

Deno.test("ticketdesk create-tickets: declarative create in the owned inbox", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#create-tickets"),
        input: {
            body: {
                inbox_id: "7",
                subject: "Refund request",
                requester: { name: "Jane Doe", email: "jane@example.com" },
                priority: "medium",
            },
        },
        mode: "replay",
        fixture: await fixture("synthetic-create-ticket"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals((result.output as Record<string, Json>).ticket_id, 44);
});

Deno.test("ticketdesk set-ticket-states: close as completed", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#set-ticket-states"),
        input: {
            body: { ...TICKET, state: "closed", state_reason: "completed" },
        },
        mode: "replay",
        fixture: await fixture("synthetic-set-ticket-state"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals((result.output as Record<string, Json>).state, "closed");
    assertEquals(result.usage.credits, {});
});

// ---------------------------------------------------------------------------
// replies and notes: the only billed call
// ---------------------------------------------------------------------------

Deno.test("ticketdesk send-replies: $0.01 per reply", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: {
            body: { ...TICKET, content: "Your account is unlocked now." },
        },
        mode: "replay",
        fixture: await fixture("synthetic-send-reply"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.01 });
    const out = result.output as Record<string, Json>;
    assertEquals(out.type, "reply");
    assertEquals(out.idempotency_key, undefined);
});

Deno.test("ticketdesk send-replies: the estimate is one reply", async () => {
    const usage = await estimateEndpoint(
        await testSealedUnit("ticketdesk#send-replies"),
        { body: { ...TICKET, content: "Hello" } },
    );
    assertEquals(usage.credits, { default: 0.01 });
});

Deno.test("ticketdesk send-replies: a rejected send is free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: { body: { ...TICKET, content: "Hello" } },
        mode: "replay",
        fixture: await fixture("synthetic-send-reply-rejected"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage.credits, {});
});

Deno.test("ticketdesk send-replies: a foreign ticket is never replied to, and free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#send-replies"),
        input: { body: { inbox_id: "7", ticket_id: "43", content: "Hello" } },
        mode: "replay",
        fixture: await fixture("synthetic-get-ticket-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage.credits, {});
});

Deno.test("ticketdesk add-notes: internal note, free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#add-notes"),
        input: { body: { ...TICKET, content: "Unlocked in admin." } },
        mode: "replay",
        fixture: await fixture("synthetic-add-note"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals((result.output as Record<string, Json>).type, "note");
    assertEquals(result.usage.credits, {});
});
