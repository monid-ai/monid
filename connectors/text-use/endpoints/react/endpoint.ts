import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinkId, zMessageId } from "../../schema/common.ts";

export const zReactBody = z.object({
    link_id: zLinkId,
    message_id: zMessageId,
    emoji: z.string().max(16).optional().describe(
        'The reaction, e.g. "👍". Omit to remove yours.',
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "React to WhatsApp Message",
        summary: "React to a message with an emoji, as the person.",
        description:
            "Adds (or, without emoji, removes) the person's reaction on a message. Needs read-and-reply access.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/react",
    request: { method: "POST", path: "/v0/partner/react" },
    input: { schema: { body: zReactBody } },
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
