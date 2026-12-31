import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zManageBody } from "../../schema/common.ts";

/** `POST /manage`: any owner action on an owned page. Kavela checks what each
 *  action takes and answers 400 with the list to a name it does not know. */
export default defineEndpoint({
    meta: {
        displayName: "Manage Hosted Page",
        summary: "Manage a hosted page or app: data, settings, WhatsApp, " +
            "payments, keys, schedules; free.",
        description:
            "Run any management action on a hosted Kavela page or app " +
            "by passing 'siteId', 'action', and optional 'input'. " +
            "Free, up to 2,000 calls per page per day. Covers about " +
            "100 actions: read, edit, and export saved data; roll back " +
            "versions; set server secrets; edit and test assistant " +
            "instructions; set access (public or invited emails); " +
            "check errors and download code; manage schedules, " +
            "WhatsApp (simulator, connecting the shop's own WhatsApp, " +
            "audience, customers), PayNow and Stripe payments or " +
            "receipts, payouts, domain purchases, and daily spending " +
            "limits.",
        notes: [
            "An unknown action answers 400 with every action's name; " +
            "what each takes is in the docs.",
            "Connecting the shop's WhatsApp, Stripe's identity check, and " +
            "paying for a domain name each return a link for a person " +
            "to open. No Kavela account is needed.",
            "owner_email.set sends the owner one confirmation email; " +
            "after they say yes, new rows and WhatsApp alerts reach " +
            "them without a Kavela account.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/manage",
    request: { method: "POST", path: "/api/v3/pages/manage" },
    input: { schema: { body: zManageBody } },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    resources: { updates: [{ id: "kavela/page", key: "$.body.siteId" }] },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/manage",
                body: {
                    site_id: body.siteId,
                    action: body.action,
                    ...(body.input !== undefined ? { input: body.input } : {}),
                } as Json,
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const file = $.optionalGet(res.body, "$.file");
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    siteId: body.siteId,
                    action: body.action,
                    result: $.optionalGet(res.body, "$.result") ?? null,
                    ...(file !== undefined ? { file } : {}),
                } as Json,
            };
        },
    },
});
