import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zInboxId, zPriority, zState } from "../../../schema/common.ts";

/**
 * /list-tickets: the tickets of an inbox you own (`GET /v1/tickets`).
 *
 * Upstream lists the WHOLE shared account and turns every unknown query
 * key into a column filter, joined by a caller-settable `joinOperator`.
 * So the query schema is STRICT (only the keys below reach the wire, no
 * `filters`, `sort`, or `joinOperator`), the USES binding pre-gates the
 * inbox, and start drops any row whose `inbox_id` is not that inbox.
 * Ticketdesk answers an empty result with 404; that becomes an empty
 * page here.
 */
export const zListTicketsQuery = z.object({
    inbox_id: zInboxId,
    state: zState.optional().describe("Only open or only closed tickets."),
    priority: zPriority.optional(),
    search: z.string().min(1).max(50).regex(/\S/).optional().describe(
        "Match subject, requester name, email, or phone; or a ticket " +
            "number.",
    ),
    offset: z.coerce.number().int().min(0).max(10000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional().describe(
        "Page size, 1-100. Default 100.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "List Tickets",
        summary:
            "List the support tickets in an inbox you own, newest first; filter by state, priority, or text.",
        description:
            "List the tickets in one of YOUR inboxes with subject, state, " +
            "priority, requester, assignee, tags, and timestamps. Filter " +
            "by state (open/closed), priority, or a search term, and page " +
            "with offset/limit. Read a ticket's conversation with " +
            "/ticket-activities before replying.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/list-tickets",
    request: { method: "GET", path: "/tickets" },
    input: { schema: { queryParams: zListTicketsQuery } },
    resources: {
        uses: [{ id: "ticketdesk/inbox", key: "$.queryParams.inbox_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const query = data.input.queryParams!;
            const res = await utils.request();
            if (res.status === 404) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    providerHttpStatus: 404,
                    output: {
                        total: 0,
                        offset: query.offset ?? 0,
                        limit: query.limit ?? 100,
                        returned: 0,
                        result: [],
                    } as Json,
                };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            // defense in depth: only rows of the gated inbox leave
            const raw = $.optionalGet(res.body, "$.result");
            const rows = Array.isArray(raw) ? raw : [];
            const mine = rows.filter((row) =>
                $.optionalGet(row, "$.inbox_id") === Number(query.inbox_id)
            );
            // upstream's total counts only what its filter matched; if a
            // row had to be dropped, that total is no longer trustworthy
            const total = mine.length === rows.length
                ? $.optionalNum(res.body, "$.total") ?? mine.length
                : mine.length;
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    total,
                    offset: $.optionalNum(res.body, "$.offset") ??
                        query.offset ?? 0,
                    limit: $.optionalNum(res.body, "$.limit") ??
                        query.limit ?? 100,
                    returned: mine.length,
                    result: mine,
                } as Json,
            };
        },
    },
});
