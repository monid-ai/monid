import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInboxId, zPriority } from "../../../schema/common.ts";

/**
 * /create-tickets: open a ticket in an inbox you own (`POST /v1/tickets`).
 * Declarative: the USES binding gates `inbox_id`, and toRequest pins the
 * wire `inbox_id` to that same gated value, so a ticket can only ever be
 * created in an owned inbox. Assignee (`user_id`) and attachments are
 * not exposed: both name objects on the shared account. Free.
 */
export const zCreateTicketBody = z.object({
    inbox_id: zInboxId,
    subject: z.string().min(2).max(200).regex(/\S/),
    requester: z.object({
        name: z.string().min(1).max(200).regex(/\S/).optional(),
        email: z.email().optional(),
        phone: z.string().min(1).max(40).regex(/\S/).optional(),
    }).strict().describe(
        "The customer the ticket is about. Give at least an email to be " +
            "able to reply.",
    ),
    description: z.string().min(1).max(20000).regex(/\S/).optional().describe(
        "The first message of the ticket.",
    ),
    priority: zPriority.optional(),
    tags: z.array(z.string().min(1).max(50).regex(/\S/)).max(20).optional(),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Create Ticket",
        summary:
            "Open a support ticket in an inbox you own, for a customer, with priority and tags.",
        description:
            "Create a ticket in one of YOUR inboxes, for example from a " +
            "chat, a phone call, or a form, so it is tracked with the " +
            "inbox's email tickets. Set the customer (requester), the " +
            "first message, priority, and tags. Free.",
        docsUrl: "https://ticketdesk.ai/docs/api",
        categories: ["customer-support"],
    },
    endpoint: "/create-tickets",
    request: { method: "POST", path: "/tickets" },
    input: {
        schema: { body: zCreateTicketBody },
        toRequest: ({ data }) => {
            const body = data.input.body as Record<string, unknown>;
            return {
                body: {
                    ...body,
                    inbox_id: Number(body.inbox_id),
                    source: "api",
                },
            };
        },
    },
    resources: {
        uses: [{ id: "ticketdesk/inbox", key: "$.body.inbox_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
