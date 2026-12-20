import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zTicketRef } from "../../../schema/common.ts";

/**
 * /ticket-activities: a ticket's conversation (`GET /v1/activities/{id}`):
 * customer emails, replies, internal notes, and system events.
 *
 * ANCHOR first: `GET /v1/tickets/{id}` proves the ticket belongs to the
 * gated inbox before the activities are read at all.
 */
export const zTicketActivitiesBody = z.object(zTicketRef).strict();

export default defineEndpoint({
    meta: {
        displayName: "Get Ticket Conversation",
        summary:
            "Read a ticket's full conversation: customer emails, replies, internal notes, and events.",
        description:
            "Read every activity on a ticket in one of YOUR inboxes, " +
            "oldest first: customer messages, replies (by people or the " +
            "AI agent), internal notes, and system events, each with its " +
            "type, author, content, attachments, and time. Read this " +
            "before sending a reply.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/ticket-activities",
    request: { method: "GET", path: "/activities/{id}" },
    input: {
        schema: { body: zTicketActivitiesBody },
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
            // explicit GET with NO body (utils.request() relays the input
            // body, and fetch refuses a GET that carries one)
            const res = await utils.http({
                method: "GET",
                path: "/v1/activities/" + body.ticket_id,
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
