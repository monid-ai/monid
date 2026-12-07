import { z } from "zod";
import { defineResource } from "@shared/core";

/**
 * text-use/whatsapp-link — one person's approved access to their WhatsApp,
 * held by the workspace that connected them.
 *
 * externalId IS the link_id (`tu_link_…`). It is a capability, but only
 * together with this provider's partner key, inside Text Use's own checks
 * (scopes, chats, send mode, 30-day expiry); the ownership gate keeps it to
 * its workspace here. `identifier` is the public link_ref (`key_…`), the
 * same id the person sees under Agents in their dashboard.
 *
 * FREE TO HOLD: Text Use charges nothing for a link; the card is the $0
 * line on a monthly clock. Access ends when the person removes it, when it
 * expires, or on release — each makes `verify` answer inactive.
 */
export default defineResource({
    slug: "whatsapp-link",
    meta: {
        displayName: "WhatsApp Link",
        summary: "A person's approved access to their own WhatsApp.",
        description:
            "Access to one person's WhatsApp that they approved through a " +
            "Text Use connect link: read only, or read and reply. $4 a " +
            "month while held. It lasts until released or until the person " +
            "removes it (and ends on its own after 45 days unused). Release " +
            "it to give the access back and stop the charge.",
        docsUrl: "https://text-use.com/llms.txt",
    },
    data: z.strictObject({
        platform: z.literal("whatsapp"),
        /** Whether the person allowed replies (and their WhatsApp allows
         *  sending) when last read. */
        canSend: z.boolean(),
        expiresAt: z.string().optional(),
    }),
    usage: {
        /** $4 a month per linked person, from approval, until released or
         *  verified gone (the person removed it, or 45 days unused). */
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: {
            rent: { consumes: { credit: "default", amount: 4 } },
        },
    },
    lifecycle: {
        /**
         * `POST /v0/partner/link`: 404 means removed, expired or never ours
         * (Text Use answers the same 404 for all three) — inactive, and the
         * host releases. Any other non-2xx throws (retriable): a rate limit
         * or a flaky read is never a verdict.
         */
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/v0/partner/link",
                body: { link_id: data.resource.externalId },
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "http_404" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "text-use link verify failed with HTTP " + res.status,
                );
            }
            const expires = utils.json.optionalStr(res.body, "$.expires_at");
            return {
                active: true,
                ...(expires !== undefined ? { periodEndIso: expires } : {}),
            };
        },
        /**
         * `POST /v0/partner/disconnect` gives the access back. Idempotent:
         * 404 (already removed) concludes too; anything else throws so the
         * release is retried.
         */
        release: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/v0/partner/disconnect",
                body: { link_id: data.resource.externalId },
            });
            if (
                !(res.status >= 200 && res.status < 300) &&
                res.status !== 404
            ) {
                throw new Error(
                    "text-use link release failed with HTTP " + res.status,
                );
            }
            return { released: true };
        },
        /** Re-read what the link may do (the person can change it). */
        refresh: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/v0/partner/link",
                body: { link_id: data.resource.externalId },
            });
            if (res.status === 404) return { active: false };
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "text-use link refresh failed with HTTP " + res.status,
                );
            }
            const expiresAt = $.optionalStr(res.body, "$.expires_at");
            return {
                active: true,
                patch: {
                    platform: "whatsapp" as const,
                    canSend: $.optionalGet(res.body, "$.can_send") === true,
                    ...(expiresAt !== undefined ? { expiresAt } : {}),
                },
            };
        },
    },
});
