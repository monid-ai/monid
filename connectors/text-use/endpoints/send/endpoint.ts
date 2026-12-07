import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zChatId, zLinkId, zMessageId } from "../../schema/common.ts";

export const zSendBody = z.object({
    link_id: zLinkId,
    chat_id: zChatId.optional().describe(
        "The chat to reply in. Give this or `to`.",
    ),
    to: z.object({
        handle: z.string().min(3).max(40).describe(
            'A phone number with country code, e.g. "+15551234567".',
        ),
    }).strict().optional().describe(
        "Start a chat with a number instead (only if the person allows new chats).",
    ),
    text: z.string().min(1).max(4096).describe(
        "The message to send, as the person.",
    ),
    reply_to: zMessageId.optional().describe("Quote this message."),
    idempotency_key: z.string().min(1).max(120).describe(
        "A unique string for this message, e.g. a UUID. Reuse it when retrying: the same key never sends twice.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Send WhatsApp Message",
        summary:
            "Send a WhatsApp message as the person (needs read-and-reply access).",
        description:
            "Queues a text message from the person's own WhatsApp to a chat they share with you (or to a number, if they allow new chats). Needs a link approved as read and reply: a read-only link answers 403. Returns the queued message; its delivery shows in /updates. Messages go out exactly as written: no limit per month and nothing added.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.10 per message sent.",
            "SENDS A REAL MESSAGE as the person to real people. Be sure of the recipient; ask the person when unsure.",
            "idempotency_key is required: reuse it when retrying so a message never goes out twice.",
        ],
    },
    endpoint: "/send",
    request: { method: "POST", path: "/v0/partner/send" },
    input: { schema: { body: zSendBody } },
    resources: {
        uses: [{ id: "text-use/whatsapp-link", key: "$.body.link_id" }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "message",
            consumes: { credit: "default", amount: 0.1 },
        },
    },
});
