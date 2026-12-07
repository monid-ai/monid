import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCursor, zLimit, zLinkId } from "../../schema/common.ts";

export const zChatsBody = z.object({
    link_id: zLinkId,
    q: z.string().max(200).optional().describe("Filter chats by name."),
    unread: z.boolean().optional().describe("Only chats with unread messages."),
    limit: zLimit.optional(),
    cursor: zCursor.optional(),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "List WhatsApp Chats",
        summary:
            "The person's WhatsApp chats, newest first, with unread counts.",
        description:
            "Lists the chats the person shares with your agent (direct chats and groups), newest activity first, with titles and unread counts. Use a chat's id with /messages or /send.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/chats",
    request: { method: "POST", path: "/v0/partner/chats" },
    input: { schema: { body: zChatsBody } },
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
