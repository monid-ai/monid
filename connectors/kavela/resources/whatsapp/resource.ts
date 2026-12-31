import { defineResource } from "@shared/core";
import { z } from "zod";
import { zWhatsappBody, zWhatsappIdBody } from "../../schema/common.ts";

/**
 * kavela/whatsapp: the AI agent of one app, open to the shop's customers.
 *
 * RENT: 15.00 a month from the day it was opened. A page let go or claimed
 * ends its agent's rent too, which `verify` then reads as gone.
 */
export default defineResource({
    slug: "whatsapp",
    meta: {
        displayName: "WhatsApp AI Agent",
        summary: "A live Kavela AI agent answering customers on the shop's " +
            "own WhatsApp; $15/month.",
        description:
            "A live WhatsApp AI agent running on a hosted Kavela app " +
            "and answering real customers on the WhatsApp the shop " +
            "already owns. Renews at $15/month from your Monid balance, " +
            "including $1 of AI balance each month, until stopped via " +
            "/whatsapp-release, page release, or claim.",
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
    },
    data: z.strictObject({ siteId: z.string() }),
    inputs: {
        create: zWhatsappBody,
        release: zWhatsappIdBody,
    },
    usage: {
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: { rent: { consumes: { credit: "default", amount: 15 } } },
    },
    lifecycle: {
        /** Alive before each charge. Gone only when Kavela names why (never
         *  a bare 404): anything else throws and is asked again. */
        verify: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/whatsapp-get",
                body: { whatsapp_id: data.resource.externalId },
            });
            const at = (path: string) =>
                typeof res.body === "object" && res.body !== null
                    ? $.optionalGet(res.body, path)
                    : undefined;
            const code = String(at("$.error.code") ?? "");
            if (
                (res.status === 404 && code === "not_found") ||
                (res.status === 410 &&
                    ["ended", "claimed", "expired"].includes(code))
            ) {
                return { active: false, inactiveReason: code };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "kavela whatsapp verify failed with HTTP " + res.status,
                );
            }
            if (at("$.whatsapp_id") !== data.resource.externalId) {
                throw new Error("kavela whatsapp verify gave another agent");
            }
            const paidUntil = at("$.paid_until");
            return {
                active: true,
                ...(typeof paidUntil === "string"
                    ? { periodEndIso: paidUntil }
                    : {}),
            };
        },
        /** Ends the rent. The agent answers to the end of the month
         *  paid for, and answers the same when asked twice. */
        release: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/whatsapp-release",
                body: { whatsapp_id: data.resource.externalId },
            });
            const $ = utils.json;
            const at = (path: string) =>
                typeof res.body === "object" && res.body !== null
                    ? $.optionalGet(res.body, path)
                    : undefined;
            const code = String(at("$.error.code") ?? "");
            const gone = (res.status === 404 && code === "not_found") ||
                (res.status === 410 &&
                    ["ended", "claimed", "expired"].includes(code));
            const released = res.status >= 200 && res.status < 300 &&
                at("$.status") === "released";
            if (!gone && !released) {
                throw new Error(
                    "kavela whatsapp release failed with HTTP " + res.status,
                );
            }
            return { released: true };
        },
        refresh: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/whatsapp-get",
                body: { whatsapp_id: data.resource.externalId },
            });
            const at = (path: string) =>
                typeof res.body === "object" && res.body !== null
                    ? $.optionalGet(res.body, path)
                    : undefined;
            const code = String(at("$.error.code") ?? "");
            if (
                (res.status === 404 && code === "not_found") ||
                (res.status === 410 &&
                    ["ended", "claimed", "expired"].includes(code))
            ) return { active: false };
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "kavela whatsapp refresh failed with HTTP " + res.status,
                );
            }
            if (at("$.whatsapp_id") !== data.resource.externalId) {
                throw new Error("kavela whatsapp refresh gave another agent");
            }
            return {
                active: true,
                patch: { siteId: data.resource.data.siteId },
            };
        },
    },
});
