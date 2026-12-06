import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zChatId,
    zCursor,
    zIsoTime,
    zLimit,
    zLinkId,
} from "../../schema/common.ts";

export const zMessagesBody = z.object({
    link_id: zLinkId,
    chat_id: zChatId,
    limit: zLimit.optional(),
    before: zIsoTime.optional().describe("Only messages before this time."),
    after: zIsoTime.optional().describe("Only messages after this time."),
    cursor: zCursor.optional(),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Read WhatsApp Chat",
        summary: "Read the messages in one of the person's WhatsApp chats.",
        description:
            "Returns a chat's messages (text, sender, time, attachments as metadata), newest first. Hidden chats answer 404.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/messages",
    request: { method: "POST", path: "/v0/partner/messages" },
    input: { schema: { body: zMessagesBody } },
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
