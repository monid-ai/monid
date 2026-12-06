import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCursor, zLimit, zLinkId } from "../../schema/common.ts";

export const zUpdatesBody = z.object({
    link_id: zLinkId,
    cursor: zCursor.optional().describe(
        "Continue after this cursor. Omit it to get everything since your last /ack (or since the person approved).",
    ),
    limit: zLimit.optional(),
    types: z.array(z.string().max(40)).max(20).optional().describe(
        'Only these event types, e.g. ["message.received"].',
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "New WhatsApp Messages",
        summary:
            "New messages and events in the person's WhatsApp since you last acknowledged them.",
        description:
            "The inbox feed: messages received and sent, reactions, edits, in the chats the person shares with you. Without a cursor it returns everything since your last /ack, so it is safe to call repeatedly; after handling the events, call /ack with the returned cursor. Hidden chats never appear.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/updates",
    request: { method: "POST", path: "/v0/partner/updates" },
    input: { schema: { body: zUpdatesBody } },
    resources: {
        uses: [{ id: "text-use/whatsapp-link", key: "$.body.link_id" }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "read",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
