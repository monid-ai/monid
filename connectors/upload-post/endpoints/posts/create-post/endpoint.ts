import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zPlatform, zProfile } from "../../../schema/common.ts";

export const zCreatePostBody = z.object({
    profile: zProfile,
    platforms: z.array(zPlatform).min(1).max(11).describe(
        "The networks to publish to, among those connected to the profile " +
            "(see /list-accounts). One post can go to several at once. " +
            "'x' is X/Twitter.",
    ),
    text: z.string().min(1).describe(
        "The post text: the caption of a video or photo post, or the " +
            "whole post when there is no media. On YouTube it is the " +
            "video title.",
    ),
    description: z.string().optional().describe(
        "Longer text where the network has a separate field (the YouTube " +
            "description, the LinkedIn commentary of a video). Defaults " +
            "to 'text'.",
    ),
    video: z.string().url().optional().describe(
        "Public HTTPS url of ONE video to publish. Leave out for a photo " +
            "or text post.",
    ),
    photos: z.array(z.string().url()).min(1).max(20).optional().describe(
        "Public HTTPS urls of the images to publish; several make a " +
            "carousel where the network supports it. Not together with " +
            "'video'.",
    ),
    scheduledDate: z.string().optional().describe(
        "ISO 8601 time to publish at (e.g. '2026-12-24T10:00:00Z'). Omit " +
            "to publish right away.",
    ),
    timezone: z.string().optional().describe(
        "IANA timezone for a scheduledDate without an offset (e.g. " +
            "'Europe/Madrid').",
    ),
    firstComment: z.string().optional().describe(
        "A comment posted under the new post right after it publishes, " +
            "on the networks that support it.",
    ),
    options: z.record(
        z.string(),
        z.union([z.string(), z.number(), z.boolean()]),
    ).optional().describe(
        "Network-specific fields, sent as Upload-Post documents them, e.g. " +
            "{ privacy_level: 'SELF_ONLY' } for TikTok, " +
            "{ pinterest_board_id: '...' }, { subreddit: '...' }, " +
            "{ privacyStatus: 'unlisted' } for YouTube. See " +
            "https://docs.upload-post.com/api/upload-video.",
    ),
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "Create Post",
        summary:
            "Publish now or schedule a video, photo carousel or text post to one or more connected networks in one call.",
        description:
            "Publish or schedule a post to the accounts connected to one of " +
            "YOUR profiles: TikTok, Instagram, YouTube, LinkedIn, " +
            "Facebook, X/Twitter, Threads, Pinterest, Reddit, Bluesky, " +
            "Google Business. Give 'video' for a video post, 'photos' for " +
            "an image or carousel post, neither for a text post. Media " +
            "must be public HTTPS urls; Upload-Post fetches them and " +
            "adapts them to each network. Returns at once with a " +
            "requestId (or a jobId when scheduled): call /get-status with " +
            "it to read each network's result and public post url.",
        docsUrl: "https://docs.upload-post.com/api/upload-video",
        categories: ["social-publishing"],
        notes: [
            "Running this SPENDS MONEY: one flat charge per post, " +
            "however many networks it targets.",
            "A network the profile has no account on is skipped and " +
            "reported as such by /get-status; the others still publish.",
        ],
    },
    endpoint: "/create-post",
    request: { method: "POST", path: "/api/upload_text" },
    input: { schema: { body: zCreatePostBody } },
    resources: {
        uses: [{ id: "upload-post/profile", key: "$.body.profile" }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "post",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
    lifecycle: {
        /**
         * The profile gate already confines the publish: `user` is the
         * gated profile and Upload-Post only publishes through the accounts
         * connected to it. The reserved fields below are the ones that
         * would change WHO or WHAT the call is about, so `options` may not
         * set them. `X-External-Id` is the tag /get-status and
         * /cancel-post check.
         */
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const reserved = [
                "user",
                "profile",
                "profile_username",
                "username",
                "platform",
                "platform[]",
                "title",
                "description",
                "video",
                "photos",
                "photos[]",
                "scheduled_date",
                "timezone",
                "first_comment",
                "async_upload",
                "external_id",
                "request_id",
                "dashboard",
                "retry_request_id",
                "retry_of_request_id",
                "retry_of",
            ];
            const clash = Object.keys(body.options ?? {}).find((key) =>
                reserved.includes(key)
            );
            if (clash !== undefined) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 400,
                    output: {
                        message: "options." + clash + " is set by the " +
                            "connector; use the top-level field instead",
                    } as Json,
                };
            }
            if (body.video !== undefined && body.photos !== undefined) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 400,
                    output: {
                        message: "Send either 'video' or 'photos', not both",
                    } as Json,
                };
            }
            const path = body.video !== undefined
                ? "/api/upload"
                : body.photos !== undefined
                ? "/api/upload_photos"
                : "/api/upload_text";
            const res = await utils.http({
                method: "POST",
                path,
                headers: {
                    "X-External-Id": "monid:" + body.profile,
                    "Idempotency-Key": data.run.runId + ":post",
                },
                body: {
                    ...(body.options ?? {}),
                    user: body.profile,
                    platform: body.platforms,
                    title: body.text,
                    ...(body.description !== undefined
                        ? { description: body.description }
                        : {}),
                    ...(body.video !== undefined ? { video: body.video } : {}),
                    ...(body.photos !== undefined
                        ? { photos: body.photos }
                        : {}),
                    ...(body.scheduledDate !== undefined
                        ? { scheduled_date: body.scheduledDate }
                        : { async_upload: true }),
                    ...(body.timezone !== undefined
                        ? { timezone: body.timezone }
                        : {}),
                    ...(body.firstComment !== undefined
                        ? { first_comment: body.firstComment }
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
            const scheduled = body.scheduledDate !== undefined;
            const requestId = $.optionalStr(res.body, "$.request_id");
            const jobId = $.optionalStr(res.body, "$.job_id");
            const warnings = $.optionalGet(res.body, "$.warnings");
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    profile: body.profile,
                    status: scheduled ? "scheduled" : "accepted",
                    requestId: scheduled ? null : requestId ?? null,
                    jobId: scheduled ? jobId ?? null : null,
                    scheduledDate: scheduled
                        ? $.optionalGet(res.body, "$.scheduled_date") ??
                            body.scheduledDate ?? null
                        : null,
                    warnings: Array.isArray(warnings) ? warnings : [],
                    next: scheduled
                        ? "Call /get-status with jobId after the " +
                            "scheduled time, or /cancel-post to cancel it."
                        : "Call /get-status with requestId every few " +
                            "seconds until status is completed or failed.",
                } as Json,
            };
        },
    },
});
