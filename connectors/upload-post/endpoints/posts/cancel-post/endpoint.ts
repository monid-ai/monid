import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zProfile } from "../../../schema/common.ts";

export const zCancelPostBody = z.object({
    profile: zProfile,
    jobId: z.string().min(1).max(128).describe(
        "The jobId /create-post returned for the scheduled post.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Cancel Scheduled Post",
        summary: "Cancel a scheduled post before it publishes.",
        description: "Cancel a post scheduled with /create-post on one of " +
            "YOUR profiles. It is removed from the queue and its media " +
            "deleted. A post that already started publishing cannot be " +
            "pulled back from the networks.",
        docsUrl:
            "https://docs.upload-post.com/api/schedule-posts#cancel-a-scheduled-post",
        categories: ["social-publishing"],
    },
    endpoint: "/cancel-post",
    request: { method: "DELETE", path: "/api/uploadposts/schedule/{jobId}" },
    input: {
        schema: { body: zCancelPostBody },
        toRequest: ({ data }) => ({
            ...data.input,
            pathParams: {
                jobId: String(
                    (data.input.body as Record<string, unknown>).jobId,
                ),
            },
        }),
    },
    resources: {
        uses: [{ id: "upload-post/profile", key: "$.body.profile" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        /** The job must belong to the gated profile: read it first and
         *  refuse (404) one scheduled on any other profile. */
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const path = "/api/uploadposts/schedule/" +
                encodeURIComponent(body.jobId);
            const read = await utils.http({ method: "GET", path });
            if (read.status < 200 || read.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: read.status,
                    output: read.body,
                };
            }
            if (
                $.optionalStr(read.body, "$.profile_username") !== body.profile
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 404,
                    output: {
                        message: "No scheduled post found with this id",
                    } as Json,
                };
            }
            const res = await utils.http({ method: "DELETE", path });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    profile: body.profile,
                    jobId: body.jobId,
                    status: "cancelled",
                } as Json,
            };
        },
    },
});
