import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zSiteBody } from "../../schema/common.ts";

/** `POST /get`: one owned page as it is now. */
export default defineEndpoint({
    meta: {
        displayName: "Get Hosted Page",
        summary: "Get a hosted page's status, use today, balance, domain, " +
            "paidUntil, and claimUrl; free.",
        description:
            "Inspect one hosted page, form page, or full web app owned " +
            "by your workspace by passing its 'siteId' (find it via " +
            "/list). Returns the live 'url', 'status' ('live', " +
            "'resting' past a daily limit, or 'offline'), current " +
            "'version', 'paidUntil', today's 'usage' against its " +
            "limits with extra requests left, 'balanceUsd', " +
            "'spentTodayUsd', 'dailyLimitUsd', 'domain', and " +
            "'claimUrl'.",
        notes: [
            "Free to call. Only returns pages owned by this workspace.",
            "A resting page is back at 00:00 UTC, or at once after " +
            "/traffic (up to a minute).",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/get",
    request: { method: "POST", path: "/api/v3/pages/get" },
    input: { schema: { body: zSiteBody } },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    resources: { uses: [{ id: "kavela/page", key: "$.body.siteId" }] },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/get",
                body: { site_id: body.siteId },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    siteId: body.siteId,
                    url: $.optionalGet(res.body, "$.url") ?? null,
                    version: $.optionalGet(res.body, "$.version") ?? null,
                    form: $.optionalGet(res.body, "$.form") === true,
                    app: $.optionalGet(res.body, "$.app") === true,
                    status: $.optionalGet(res.body, "$.status") ?? null,
                    paidUntil: $.optionalGet(res.body, "$.paid_until") ?? null,
                    domain: $.optionalGet(res.body, "$.domain") ?? null,
                    usage: $.optionalGet(res.body, "$.usage") ?? null,
                    balanceUsd: $.optionalGet(res.body, "$.balance_usd") ??
                        null,
                    spentTodayUsd: $.optionalGet(
                        res.body,
                        "$.spent_today_usd",
                    ) ?? null,
                    dailyLimitUsd: $.optionalGet(
                        res.body,
                        "$.daily_limit_usd",
                    ) ?? null,
                    claimUrl: $.optionalGet(res.body, "$.claim_url") ?? null,
                } as Json,
            };
        },
    },
});
