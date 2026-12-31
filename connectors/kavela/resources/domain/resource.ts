import { defineResource } from "@shared/core";
import { z } from "zod";
import { zDomainBody, zDomainIdBody } from "../../schema/common.ts";

/**
 * kavela/domain: the user's own domain on one `kavela/page`.
 *
 * RENT: 5.00 a month from the day it was connected. A page let go or claimed
 * ends its domain's rent too, which `verify` then reads as gone.
 */
export default defineResource({
    slug: "domain",
    meta: {
        displayName: "Custom Domain",
        summary: "A custom domain connected to a hosted page or app; $5/month.",
        description:
            "A domain the user owns, connected to a hosted Kavela page " +
            "or app of this workspace. Billed at $5/month from your " +
            "Monid balance until released with /domain-release, or " +
            "until its page is released or claimed.",
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
    },
    data: z.strictObject({ hostname: z.string(), siteId: z.string() }),
    inputs: {
        create: zDomainBody,
        release: zDomainIdBody,
    },
    usage: {
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: { rent: { consumes: { credit: "default", amount: 5 } } },
    },
    lifecycle: {
        /** Alive before each charge. Gone only when Kavela names why (never
         *  a bare 404): anything else throws and is asked again. */
        verify: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/domain-get",
                body: { domain_id: data.resource.externalId },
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
                    "kavela domain verify failed with HTTP " + res.status,
                );
            }
            if (at("$.domain_id") !== data.resource.externalId) {
                throw new Error("kavela domain verify gave another domain");
            }
            const paidUntil = at("$.paid_until");
            return {
                active: true,
                ...(typeof paidUntil === "string"
                    ? { periodEndIso: paidUntil }
                    : {}),
            };
        },
        /** Ends the rent. Kavela keeps the domain up to the end of the month
         *  paid for, and answers the same when asked twice. */
        release: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/domain-release",
                body: { domain_id: data.resource.externalId },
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
                    "kavela domain release failed with HTTP " + res.status,
                );
            }
            return { released: true };
        },
        refresh: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/domain-get",
                body: { domain_id: data.resource.externalId },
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
                    "kavela domain refresh failed with HTTP " + res.status,
                );
            }
            if (at("$.domain_id") !== data.resource.externalId) {
                throw new Error("kavela domain refresh gave another domain");
            }
            return {
                active: true,
                patch: {
                    hostname: typeof at("$.hostname") === "string"
                        ? at("$.hostname") as string
                        : data.resource.data.hostname,
                    siteId: data.resource.data.siteId,
                },
            };
        },
    },
});
