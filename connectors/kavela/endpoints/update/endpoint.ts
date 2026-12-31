import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zUpdateBody } from "./schema/inputs.ts";

/** `POST /update`: one change to an owned page, at the same link. */
export default defineEndpoint({
    meta: {
        displayName: "Update Hosted Page",
        summary: "Update files, roll back up to 10 versions, or take a page " +
            "offline; free.",
        description:
            "Update an existing Kavela website, landing page, report, " +
            "dashboard, form page, or full web app in place without " +
            "changing its URL. Pass 'siteId' (from /publish, " +
            "/publish-form, /publish-app, or /list) and one of: 'html' " +
            "(single HTML string), 'files' (up to 50 files / 2 MB for " +
            "static and form pages, or up to 200 files / 10 MB for " +
            "full apps, including index.html), 'rollbackVersion' " +
            "(revert to any of the last 10 published versions), or " +
            "'offline' set to true (take the page offline), or 'online' " +
            "set to true (put the same version back). Works only on pages owned by your workspace.",
        notes: [
            "Free to call. Keeps the exact same URL and existing " +
            "paidUntil renewal date.",
            "Changes (updates, rollbacks, and taking a page offline) " +
            "can take up to a minute to show for all visitors; " +
            "checking the live URL immediately may briefly show the " +
            "previous version.",
            "Limited to 50 updates per page in 24 hours (429 " +
            "too_many); taking a page offline with offline: true is " +
            "never rate-limited.",
            "Updates to the same page run one at a time; if an update " +
            "waits more than 25 seconds behind another, it returns 409 " +
            "busy so you can retry.",
            "Same content and file rules apply on updates (passwords, " +
            "card numbers, OTPs, pages that redirect by themselves, " +
            "file fields in forms, and app-only files on static/form " +
            "pages are refused with no charge).",
            "Taking a page offline stops visits within a minute but does " +
            "not stop monthly renewal; call /release to stop renewals.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/update",
    request: { method: "POST", path: "/api/v3/pages/update" },
    input: { schema: { body: zUpdateBody } },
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
                path: "/api/v3/pages/update",
                body: {
                    site_id: body.siteId,
                    ...(body.html !== undefined ? { html: body.html } : {}),
                    ...(body.files !== undefined ? { files: body.files } : {}),
                    ...(body.filesUrl !== undefined
                        ? { files_url: body.filesUrl }
                        : {}),
                    ...(body.rollbackVersion !== undefined
                        ? { rollback_version: body.rollbackVersion }
                        : {}),
                    ...(body.offline !== undefined
                        ? { offline: body.offline }
                        : {}),
                    ...(body.online !== undefined
                        ? { online: body.online }
                        : {}),
                    ...(body.dropSavedFields !== undefined
                        ? { drop_saved_fields: body.dropSavedFields }
                        : {}),
                } as Json,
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
                    status: $.optionalGet(res.body, "$.status") ?? null,
                    paidUntil: $.optionalGet(res.body, "$.paid_until") ?? null,
                } as Json,
            };
        },
    },
});
