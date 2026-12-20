import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zTicketRef } from "../../../schema/common.ts";

/**
 * /get-tickets: one ticket (`GET /v1/tickets/{id}`). The USES binding
 * gates the inbox; the PAIR CHECK proves the fetched ticket belongs to
 * it (`$.inbox.inbox_id`). A ticket in another inbox is the same 404 as
 * a missing one.
 */
export const zGetTicketBody = z.object(zTicketRef).strict();

export default defineEndpoint({
    meta: {
        displayName: "Get Ticket",
        summary:
            "Get one ticket in an inbox you own: subject, description, state, priority, requester, tags.",
        description:
            "Fetch one ticket from one of YOUR inboxes: subject, the " +
            "original description, state and state reason, priority, " +
            "source, tags, requester, participants, and timestamps. For " +
            "the replies and notes, use /ticket-activities.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/get-tickets",
    request: { method: "GET", path: "/tickets/{id}" },
    input: {
        schema: { body: zGetTicketBody },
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
            // explicit GET with NO body: utils.request() would relay the
            // input body, and fetch refuses a GET that carries one
            const res = await utils.http({
                method: "GET",
                path: "/v1/tickets/" + body.ticket_id,
            });
            // ONE answer for a missing ticket and a ticket of another
            // inbox: same status, same body, no upstream status, so a
            // caller cannot probe which ticket ids exist
            if (
                res.status === 404 ||
                (res.status >= 200 && res.status < 300 &&
                    $.optionalGet(res.body, "$.inbox.inbox_id") !==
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
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
