import { defineResource } from "@shared/core";
import { z } from "zod";
import {
    zPublishAppBody,
    zPublishBody,
    zSiteBody,
} from "../../schema/common.ts";

/**
 * kavela/page: one page or site online at its own address.
 *
 * RENT: one FIXED line a month from the day it was published, 0.20 on the
 * card. A page with a form, or a full app, costs 1.20, which its seed and every verify
 * report as `observedUsage` (fixed lines are sticky to the larger).
 */
export default defineResource({
    slug: "page",
    meta: {
        displayName: "Hosted Page",
        summary: "A hosted HTML page, form page, or multi-user web app " +
            "owned by your workspace.",
        description: "A live HTTPS website, form page, or multi-user web app " +
            "owned by this workspace on Kavela. Monthly renewal is " +
            "billed from your Monid balance until released or claimed: " +
            "$0.20/month for static pages (the base card rate) and " +
            "$1.20/month for form pages and full web apps (reported " +
            "via observed usage). First-month charges happen at " +
            "publish ($0.20 static, $1.20 form, $4.49 full app). " +
            "Updates, rollbacks, answer reads, and status checks are " +
            "free. A released or unrenewed page stays online until its " +
            "paidUntil date, and its files and saved data are deleted " +
            "30 days after going offline.",
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
    },
    data: z.strictObject({
        url: z.string(),
        form: z.boolean(),
        app: z.boolean(),
    }),
    inputs: {
        create: z.union([zPublishBody, zPublishAppBody]),
        update: zSiteBody,
        release: zSiteBody,
    },
    usage: {
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: { rent: { consumes: { credit: "default", amount: 0.2 } } },
    },
    lifecycle: {
        /** Alive before each charge. Gone only when Kavela names why (never
         *  a bare 404): anything else throws and is asked again. */
        verify: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/get",
                body: { site_id: data.resource.externalId },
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
                    "kavela page verify failed with HTTP " + res.status,
                );
            }
            if (at("$.site_id") !== data.resource.externalId) {
                throw new Error("kavela page verify gave another page");
            }
            const paidUntil = at("$.paid_until");
            const rent = at("$.rent_usd");
            return {
                active: true,
                ...(typeof paidUntil === "string"
                    ? { periodEndIso: paidUntil }
                    : {}),
                observedUsage: {
                    rent: {
                        credit: "default",
                        amount: typeof rent === "number" && rent > 0
                            ? rent
                            : data.resource.data.form || data.resource.data.app
                            ? 1.2
                            : 0.2,
                    },
                },
            };
        },
        /** Ends the rent. Kavela keeps the page up to the end of the month
         *  paid for, and answers the same when asked twice. */
        release: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/release",
                body: { site_id: data.resource.externalId },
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
                    "kavela page release failed with HTTP " + res.status,
                );
            }
            return { released: true };
        },
        refresh: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/get",
                body: { site_id: data.resource.externalId },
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
                    "kavela page refresh failed with HTTP " + res.status,
                );
            }
            if (at("$.site_id") !== data.resource.externalId) {
                throw new Error("kavela page refresh gave another page");
            }
            return {
                active: true,
                patch: {
                    url: typeof at("$.url") === "string"
                        ? at("$.url") as string
                        : data.resource.data.url,
                    form: data.resource.data.form,
                    app: data.resource.data.app,
                },
            };
        },
    },
});
