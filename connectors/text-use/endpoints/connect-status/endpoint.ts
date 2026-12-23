import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";

export const zConnectStatusBody = z.object({
    connect_id: z.string().regex(/^tu_dc_[A-Za-z0-9_-]{32}$/).describe(
        "The connect_id from /connect.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Check WhatsApp Connection",
        summary:
            "Poll after /connect: returns link_id once the person approves.",
        description:
            "Call every few seconds after /connect. While the person hasn't approved yet it answers 409 authorization_pending (free, try again); 403 access_denied if they declined; 410 if the link expired. Once approved it returns link_id (pass it to every other Text Use endpoint), can_send (whether replies are allowed) and expires_at. The connection is then a WhatsApp Link resource of your workspace.",
        categories: ["whatsapp", "messaging"],
        notes: [
            "Free.",
            "A pending answer is a 409, not a failure: wait 3 seconds and call again.",
        ],
    },
    endpoint: "/connect-status",
    request: { method: "POST", path: "/v0/partner/connect/status" },
    input: { schema: { body: zConnectStatusBody } },
    resources: {
        provisions: [{
            id: "text-use/whatsapp-link",
            /**
             * PURE, on the RAW success body (only a 200 settles here — a
             * pending 409 is data and provisions nothing). A 2xx without
             * a link_id is never "nothing provisioned": the throw raises
             * PROVISION_CONSTRUCT.
             */
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const linkId = $.optionalStr(data.output, "$.link_id");
                if (linkId === undefined) {
                    throw new Error(
                        "text-use returned success but no link_id",
                    );
                }
                const ref = $.optionalStr(data.output, "$.link_ref");
                const expiresAt = $.optionalStr(data.output, "$.expires_at");
                return {
                    resource: "text-use/whatsapp-link",
                    externalId: linkId,
                    identifier: ref ?? "whatsapp-link",
                    data: {
                        platform: "whatsapp" as const,
                        canSend:
                            $.optionalGet(data.output, "$.can_send") === true,
                        ...(expiresAt !== undefined ? { expiresAt } : {}),
                    },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
