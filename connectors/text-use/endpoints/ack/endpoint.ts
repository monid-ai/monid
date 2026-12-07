import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCursor, zLinkId } from "../../schema/common.ts";

export const zAckBody = z.object({
    link_id: zLinkId,
    cursor: zCursor.describe("The cursor returned by /updates."),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Acknowledge WhatsApp Updates",
        summary:
            "Mark updates handled, so the next /updates starts after them.",
        description:
            "After handling what /updates returned, call this with its cursor. The next /updates without a cursor then starts after it.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "Free.",
        ],
    },
    endpoint: "/ack",
    request: { method: "POST", path: "/v0/partner/ack" },
    input: { schema: { body: zAckBody } },
    resources: {
        uses: [{ id: "text-use/whatsapp-link", key: "$.body.link_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
