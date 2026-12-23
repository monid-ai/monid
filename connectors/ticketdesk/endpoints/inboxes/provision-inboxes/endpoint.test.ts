import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { estimateEndpoint, runEndpoint, testSealedUnit } from "@shared/testing";
import { fixture, replayAll } from "../../../test-data.ts";

const INPUT = {
    body: { name: "Acme Support", alias: "acme-support", prefix: "ACME" },
};
const SEED = {
    email: "acme-support@e.ticketdesk.ai",
    name: "Acme Support",
    externalRefs: { agent: "11" },
};

Deno.test("ticketdesk#provision-inboxes happy: agent, inbox, AI replies; seed and stripped output", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: INPUT,
        fixture: await fixture("synthetic-provision-happy"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const seed = result.resources?.provisions?.[0];
    assert(seed !== undefined, "expected a provision seed");
    assertEquals(seed.resource, "ticketdesk/inbox");
    assertEquals(seed.externalId, "7");
    assertEquals(seed.identifier, "acme-support@e.ticketdesk.ai");
    assertEquals(seed.data, SEED);
    const out = result.output as Record<string, Json>;
    assertEquals(out.inbox_id, 7);
    assertEquals(out.ai_replies, true);
    assertEquals(out.account_id, undefined);
});

Deno.test("ticketdesk#provision-inboxes: a rejected inbox create deletes the new agent, no seed", async () => {
    // replayAll fails unless the trailing DELETE /v1/agents/11 is made
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: INPUT,
        fixture: await fixture("synthetic-provision-alias-taken"),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources, undefined);
});

Deno.test("ticketdesk#provision-inboxes: a failed agent delete is retried", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: INPUT,
        // DELETE answers 500, then 200: both calls must be made
        fixture: await fixture("synthetic-provision-cleanup-retried"),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.resources, undefined);
});

Deno.test("ticketdesk#provision-inboxes: an inbox create that throws but committed is reconciled as created", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: INPUT,
        fixture: await fixture("synthetic-provision-create-committed"),
        throwAt: [1],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.resources?.provisions?.[0].externalId, "7");
    assertEquals(result.resources?.provisions?.[0].data, SEED);
    assertEquals((result.output as Record<string, Json>).ai_replies, true);
});

Deno.test("ticketdesk#provision-inboxes: an inbox create that throws and never committed deletes the agent and rethrows", async () => {
    const unit = await testSealedUnit("ticketdesk#provision-inboxes");
    const fx = await fixture("synthetic-provision-create-absent");
    // replayAll also asserts the reconcile read AND the agent delete ran
    await assertRejects(
        () => replayAll({ unit, input: INPUT, fixture: fx, throwAt: [1] }),
        Error,
        "connection reset",
    );
});

Deno.test("ticketdesk#provision-inboxes: a failed automation degrades to an inbox without AI replies", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: INPUT,
        fixture: await fixture("synthetic-provision-no-ai-replies"),
    });
    assertEquals(result.httpStatus, 200);
    // the inbox exists, so it is still seeded (its release deletes the agent)
    assertEquals(result.resources?.provisions?.[0].data, SEED);
    assertEquals((result.output as Record<string, Json>).ai_replies, false);
});

Deno.test("ticketdesk#provision-inboxes provider error: an agent-limit 402 is data, nothing else called", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#provision-inboxes"),
        input: INPUT,
        fixture: await fixture("synthetic-provision-agent-limit"),
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources, undefined);
});

Deno.test("ticketdesk#provision-inboxes schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#provision-inboxes");
    const rejected: Record<string, Json>[] = [
        { name: "Acme Support" },
        { name: "Acme Support", alias: "a" },
        { name: "   ", alias: "acme" },
        { name: "Acme Support", alias: "acme support" },
        { name: "Acme Support", alias: "acme", prefix: "TOOLONGPREFIX" },
        { name: "Acme Support", alias: "acme", agent_id: 3 },
    ];
    for (const body of rejected) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    assertEquals(
        await estimateEndpoint(unit, {
            body: { name: "A", alias: "a.b_c-d", instructions: "Be brief." },
        }),
        { credits: {}, evidence: {} },
    );
});

// No live test: it creates a real inbox and AI agent. Run it deliberately
// with `deno task engine:run`, then /release-inboxes.
