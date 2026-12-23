import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCursor, zLimit, zLinkId } from "../../schema/common.ts";

export const zContactsBody = z.object({
    link_id: zLinkId,
    q: z.string().max(200).optional().describe(
        'A name or number to find, e.g. "Mom".',
    ),
    limit: zLimit.optional(),
    cursor: zCursor.optional(),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Find WhatsApp Contact",
        summary: "Find someone in the person's WhatsApp by name or number.",
        description:
            'Looks up the person\'s contacts by name or number and returns each match with its direct chat id, so "text Mom" becomes /send with that chat_id.',
        categories: ["whatsapp", "messaging"],
        notes: [
            "$0.001 per call.",
        ],
    },
    endpoint: "/contacts",
    request: { method: "POST", path: "/v0/partner/contacts" },
    input: { schema: { body: zContactsBody } },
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
