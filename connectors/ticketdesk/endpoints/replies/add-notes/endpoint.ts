import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zTicketRef } from "../../../schema/common.ts";

/**
 * /add-notes: an internal note on a ticket (`POST /v1/activities`,
 * `type: "note"`). Only the help desk team sees it; nothing is emailed.
 * Free. Same anchor and authorship as /send-replies.
 */
export const zAddNoteBody = z.object({
    ...zTicketRef,
    content: z.string().min(1).max(20000).regex(/\S/).describe(
        "The note text. Visible to the team only, never emailed.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Add Internal Note",
        summary:
            "Add an internal note to a ticket in an inbox you own; never emailed to the customer.",
        description:
            "Add a note to a ticket in one of YOUR inboxes for the team: " +
            "findings, context, a hand-off. The customer never sees it. " +
            "Free.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/add-notes",
    request: { method: "POST", path: "/activities" },
    input: { schema: { body: zAddNoteBody } },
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
            const inboxName = $.optionalStr(
                data.resources?.inbox_id?.data ?? {},
                "$.name",
            );
            const res = await utils.http({
                method: "POST",
                path: "/v1/activities",
                body: {
                    ticket_id: Number(body.ticket_id),
                    type: "note",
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
