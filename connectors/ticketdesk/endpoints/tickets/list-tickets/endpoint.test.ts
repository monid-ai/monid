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
    liveOwned,
    OWNED,
    replayAll,
} from "../../../test-data.ts";

Deno.test("ticketdesk#list-tickets happy: rows of another inbox never leave", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "7" } },
        fixture: await fixture("synthetic-list-tickets"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    const rows = out.result as Record<string, Json>[];
    assertEquals(rows.map((row) => row.ticket_id), [42]);
    assertEquals(out.returned, 1);
    // a row was dropped, so upstream's total no longer applies
    assertEquals(out.total, 1);
    assertEquals(rows[0].account_id, undefined);
});

Deno.test("ticketdesk#list-tickets: upstream's empty-list 404 is an empty page", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "7", state: "closed" } },
        fixture: await fixture("synthetic-list-tickets-empty"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        total: 0,
        offset: 0,
        limit: 100,
        returned: 0,
        result: [],
    });
});

Deno.test("ticketdesk#list-tickets provider error: a 401 is data, zero usage", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "7" } },
        fixture: await fixture("synthetic-unauthorized-list-tickets"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#list-tickets: an inbox you do not own is a 404, upstream untouched", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-tickets"),
        input: { queryParams: { inbox_id: "8" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("ticketdesk#list-tickets schema gate: keys that would widen the filter are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#list-tickets");
    const rejected: Record<string, Json>[] = [
        // Ticketdesk turns unknown keys into column filters joined by
        // joinOperator: none of them may reach the wire
        { inbox_id: "7", joinOperator: "or" },
        { inbox_id: "7", filters: "[]" },
        { inbox_id: "7", account_id: "5" },
        { inbox_id: "7", state: "pending" },
        { inbox_id: "7", limit: 0 },
        { state: "open" },
    ];
    for (const queryParams of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    resources: OWNED,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(queryParams),
        );
    }
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: {
                inbox_id: "7",
                state: "open",
                priority: "high",
                search: "login",
                offset: 0,
                limit: 100,
            },
        }),
        { credits: {}, evidence: {} },
    );
});

Deno.test({
    name:
        "ticketdesk#list-tickets live (gated on TICKETDESK_API_KEY + TICKETDESK_E2E_INBOX_ID)",
    ignore: liveSkip("ticketdesk") || !LIVE_INBOX_ID,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("ticketdesk#list-tickets"),
            input: { queryParams: { inbox_id: LIVE_INBOX_ID!, limit: 5 } },
            mode: "live",
            resources: liveOwned(LIVE_INBOX_ID!),
        });
        assertEquals(result.httpStatus, 200);
        const rows = (result.output as Record<string, Json>).result;
        assert(Array.isArray(rows));
        for (const row of rows as Record<string, Json>[]) {
            assertEquals(row.inbox_id, Number(LIVE_INBOX_ID));
        }
    },
});
