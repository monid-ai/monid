import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zTicketRef } from "../../../schema/common.ts";

/**
 * /send-replies: email a reply to the ticket's customer
 * (`POST /v1/activities`, `type: "reply"`). $0.01 per reply.
 *
 * ANCHOR first: the ticket must belong to the gated inbox. The reply is
 * authored as `actor_type: "ai"` under the inbox's name, so the help desk
 * shows who answered (an AI agent for that inbox), not the operator
 * account that holds the API key. A rejected send (no inbox on the
 * ticket, a mail failure) is a vendor 4xx: data, zero usage.
 */
export const zSendReplyBody = z.object({
    ...zTicketRef,
    content: z.string().min(1).max(20000).regex(/\S/).describe(
        "The reply text to email to the customer. Plain text or simple " +
            "HTML.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Send Reply",
        summary:
            "Email a reply to the customer on a ticket in an inbox you own; $0.01 per reply.",
        description:
            "Send a reply on a ticket in one of YOUR inboxes. Ticketdesk " +
            "emails it to the customer from the inbox address, in the " +
            "same thread, and adds it to the ticket's conversation. Read " +
            "/ticket-activities first. For a comment only your team " +
            "sees, use /add-notes.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
        notes: [
            "Running this SPENDS MONEY: $0.01 per reply.",
            "A sent email cannot be recalled.",
        ],
    },
    endpoint: "/send-replies",
    request: { method: "POST", path: "/activities" },
    input: { schema: { body: zSendReplyBody } },
    resources: {
        uses: [{ id: "ticketdesk/inbox", key: "$.body.inbox_id" }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "reply",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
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
            const inboxName = $.optionalStr(
                data.resources?.inbox_id?.data ?? {},
                "$.name",
            );
            const res = await utils.http({
                method: "POST",
                path: "/v1/activities",
                body: {
                    ticket_id: Number(body.ticket_id),
                    type: "reply",
                    content: body.content,
                    actor_type: "ai",
                    ...(inboxName !== undefined
                        ? { actor_name: inboxName }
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
