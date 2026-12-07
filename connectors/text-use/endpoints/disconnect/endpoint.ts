import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinkId } from "../../schema/common.ts";

export const zDisconnectBody = z.object({ link_id: zLinkId }).strict();

export default defineEndpoint({
    meta: {
        displayName: "Disconnect WhatsApp",
        summary: "Give the person's WhatsApp access back (ends the link).",
        description:
            "Ends this link: your agent can no longer read or send for this person until they connect again. The person can also remove it themselves at any time.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "Free.",
        ],
    },
    endpoint: "/disconnect",
    request: { method: "POST", path: "/v0/partner/disconnect" },
    input: { schema: { body: zDisconnectBody } },
    resources: {
        releases: [{ id: "text-use/whatsapp-link", key: "$.body.link_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** LOCAL ack — the release itself (POST /v0/partner/disconnect)
         *  is the host's wind-down through the resource's lifecycle. */
        // deno-lint-ignore require-await
        start: async () => ({
            kind: "COMPLETED",
            httpStatus: 202,
            output: {
                status: "disconnect_requested",
                note: "This link stops working in a moment; connect again " +
                    "with /connect to get access back.",
            },
        }),
    },
});
