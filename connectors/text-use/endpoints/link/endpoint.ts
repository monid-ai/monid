import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinkId } from "../../schema/common.ts";

export const zLinkBody = z.object({ link_id: zLinkId }).strict();

export default defineEndpoint({
    meta: {
        displayName: "WhatsApp Link Status",
        summary:
            "What a connected person's link may do now: read, send, until when.",
        description:
            "Returns what this link can do right now: scopes, can_send, the connected account and expires_at. A 404 means the person removed the access or it expired: connect again with /connect.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "Free.",
        ],
    },
    endpoint: "/link",
    request: { method: "POST", path: "/v0/partner/link" },
    input: { schema: { body: zLinkBody } },
    resources: {
        uses: [{ id: "text-use/whatsapp-link", key: "$.body.link_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
