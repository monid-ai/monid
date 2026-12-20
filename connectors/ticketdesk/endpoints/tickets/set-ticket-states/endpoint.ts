import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zState, zStateReason, zTicketRef } from "../../../schema/common.ts";

/**
 * /set-ticket-states: close or reopen a ticket
 * (`PATCH /v1/tickets/{id}/state`). ANCHOR first: the ticket must belong
 * to the gated inbox. Free.
 */
export const zSetTicketStateBody = z.object({
    ...zTicketRef,
    state: zState.describe("closed to resolve the ticket, open to reopen."),
    state_reason: zStateReason.optional().describe(
        "Why it was closed: completed (resolved), not_planned, or " +
            "duplicate. Only with state closed.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Close or Reopen Ticket",
        summary:
            "Close a ticket (completed, not planned, duplicate) or reopen it, in an inbox you own.",
        description:
            "Set the state of a ticket in one of YOUR inboxes: close it " +
            "with a reason once the customer's issue is resolved, or " +
            "reopen it. Free.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/set-ticket-states",
    request: { method: "PATCH", path: "/tickets/{id}/state" },
    input: {
        schema: { body: zSetTicketStateBody },
        toRequest: ({ data }) => ({
            ...data.input,
            pathParams: {
                id: String(
                    (data.input.body as Record<string, unknown>).ticket_id,
                ),
            },
        }),
    },
    resources: {
        uses: [{ id: "ticketdesk/inbox", key: "$.body.inbox_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const ticket = await utils.http({
                method: "GET",
                path: "/v1/tickets/" + body.ticket_id,
            });
            // ONE answer for a missing ticket and a ticket of another
            // inbox: same status, same body, no upstream status, so a
            // caller cannot probe which ticket ids exist
            if (
                ticket.status === 404 ||
                (ticket.status >= 200 && ticket.status < 300 &&
                    $.optionalGet(ticket.body, "$.inbox.inbox_id") !==
                        Number(body.inbox_id))
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 404,
                    output: {
                        code: "ticket_not_found",
                        message: "Ticket " + body.ticket_id + " not found",
                    } as Json,
                };
            }
            if (ticket.status < 200 || ticket.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: ticket.status,
                    output: ticket.body,
                };
            }
            const res = await utils.http({
                method: "PATCH",
                path: "/v1/tickets/" + body.ticket_id + "/state",
                body: {
                    state: body.state,
                    ...(body.state_reason !== undefined &&
                            body.state === "closed"
                        ? { state_reason: body.state_reason }
                        : {}),
                },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
