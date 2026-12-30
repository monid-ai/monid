import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zAnswersBody } from "./schema/inputs.ts";

/** `POST /submissions`: what people sent through an owned form page. */
export default defineEndpoint({
    meta: {
        displayName: "Get Form Answers",
        summary: "See who signed up, RSVP'd, or answered your hosted " +
            "survey, waitlist, or form; free.",
        description: "Fetch answers submitted to /_submit on a form page " +
            "(waitlist, RSVP, survey, or intake form) owned by your " +
            "workspace. Pass 'siteId', plus optional 'since' (ISO " +
            "timestamp filter; inclusive, so entries at or after " +
            "'since' are returned) and 'cursor' (pagination token). " +
            "Returns up to 50 saved answers per call, newest first.",
        notes: [
            "Free to call. Only works on form pages created with " +
            "/publish-form and owned by your workspace.",
            "'since' is inclusive (>=): advance 'since' past the " +
            "newest seen timestamp or deduplicate by answer id when " +
            "polling.",
            "Export answers before an ended page goes offline; saved " +
            "answers are permanently deleted 30 days after an ended " +
            "page goes offline.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/answers",
    request: { method: "POST", path: "/api/v3/pages/submissions" },
    input: { schema: { body: zAnswersBody } },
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
                path: "/api/v3/pages/submissions",
                body: {
                    site_id: body.siteId,
                    ...(body.since !== undefined ? { since: body.since } : {}),
                    ...(body.cursor !== undefined
                        ? { cursor: body.cursor }
                        : {}),
                },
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
                    answers: $.optionalGet(res.body, "$.submissions") ?? [],
                    total: $.optionalGet(res.body, "$.total_count") ?? 0,
                    nextCursor: $.optionalGet(res.body, "$.next_cursor") ??
                        null,
                } as Json,
            };
        },
    },
});
