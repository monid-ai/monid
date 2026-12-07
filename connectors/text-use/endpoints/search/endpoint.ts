import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zChatId,
    zCursor,
    zIsoTime,
    zLimit,
    zLinkId,
} from "../../schema/common.ts";

export const zSearchBody = z.object({
    link_id: zLinkId,
    q: z.string().min(1).max(200).describe("Words to find."),
    chat_id: zChatId.optional().describe("Only in this chat."),
    since: zIsoTime.optional(),
    until: zIsoTime.optional(),
    limit: zLimit.optional(),
    cursor: zCursor.optional(),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Search WhatsApp Messages",
        summary: "Full-text search across the person's WhatsApp messages.",
        description:
            "Finds messages containing the given words across the chats the person shares, optionally within one chat or a time range.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/search",
    request: { method: "POST", path: "/v0/partner/search" },
    input: { schema: { body: zSearchBody } },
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
