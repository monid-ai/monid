import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zChatId, zLinkId } from "../../schema/common.ts";

export const zMarkReadBody = z.object({ link_id: zLinkId, chat_id: zChatId })
    .strict();

export default defineEndpoint({
    meta: {
        displayName: "Mark WhatsApp Chat Read",
        summary: "Mark a chat as read on the person's WhatsApp.",
        description:
            "Marks every message in the chat as read, as if the person opened it.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/mark-read",
    request: { method: "POST", path: "/v0/partner/mark-read" },
    input: { schema: { body: zMarkReadBody } },
    resources: {
        uses: [{ id: "text-use/whatsapp-link", key: "$.body.link_id" }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "action",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
