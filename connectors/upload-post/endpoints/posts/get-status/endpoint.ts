import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zProfile } from "../../../schema/common.ts";

export const zGetStatusBody = z.object({
    profile: zProfile,
    requestId: z.string().min(1).max(128).optional().describe(
        "The requestId /create-post returned for a post published right " +
            "away.",
    ),
    jobId: z.string().min(1).max(128).optional().describe(
        "The jobId /create-post returned for a scheduled post.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Get Post Status",
        summary:
            "Check a post's result per network, with each public post url once published.",
        description: "Read a post created with /create-post, by requestId " +
            "(published right away) or jobId (scheduled): overall status " +
            "(pending, in_progress, completed, failed) and, per network, " +
            "its state (queued, processing, completed, failed), whether it " +
            "succeeded, the public post url, and the network's " +
            "error when it failed or was skipped. Poll every few seconds " +
            "after a publish; a video can take a few minutes.",
        docsUrl: "https://docs.upload-post.com/api/upload-status",
        categories: ["social-publishing"],
        notes: [
            "Send exactly one of requestId or jobId; neither or both " +
            "answers 400 before any call, with nothing billed.",
        ],
    },
    endpoint: "/get-status",
    request: { method: "GET", path: "/api/uploadposts/status" },
    input: { schema: { body: zGetStatusBody } },
    resources: {
        uses: [{ id: "upload-post/profile", key: "$.body.profile" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** Every post this connector creates carries the external id
         *  `monid:<profile>`; a post with another tag, or none, is not this
         *  workspace's and answers the same 404 as an unknown id. */
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            if ((body.requestId === undefined) === (body.jobId === undefined)) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 400,
                    output: {
                        message: "Send exactly one of requestId or jobId",
                    } as Json,
                };
            }
            const res = await utils.http({
                method: "GET",
                path: "/api/uploadposts/status",
                queryParams: body.requestId !== undefined
                    ? { request_id: body.requestId }
                    : { job_id: body.jobId! },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            if (
                $.optionalStr(res.body, "$.external_id") !==
                    "monid:" + body.profile
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 404,
                    output: { message: "No post found with this id" } as Json,
                };
            }
            const rows = $.optionalGet(res.body, "$.results");
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    profile: body.profile,
                    requestId: body.requestId ?? null,
                    jobId: body.jobId ?? null,
                    status: $.optionalGet(res.body, "$.status") ?? null,
                    completed: $.optionalGet(res.body, "$.completed") ?? null,
                    total: $.optionalGet(res.body, "$.total") ?? null,
                    results: (Array.isArray(rows) ? rows : []).map((row) => ({
                        platform: $.optionalGet(row, "$.platform") ?? null,
                        status: $.optionalGet(row, "$.status") ?? null,
                        success: $.optionalGet(row, "$.success") === true,
                        skipped: $.optionalGet(row, "$.skipped") === true,
                        postUrl: $.optionalGet(row, "$.post_url") ??
                            $.optionalGet(row, "$.url") ?? null,
                        error: $.optionalGet(row, "$.error_message") ??
                            $.optionalGet(row, "$.error") ?? null,
                        errorCode: $.optionalGet(row, "$.error_code") ?? null,
                    })),
                } as Json,
            };
        },
    },
});
