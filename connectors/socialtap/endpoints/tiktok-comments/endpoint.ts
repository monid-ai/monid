import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokCommentsQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/comments: top-level comments with exact like and reply counts. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Comments",
        summary: "Returns the public top-level comments on a TikTok video " +
            "or photo post, a page at a time, in TikTok's ranking.",
        description: "Returns the public top-level comments on a TikTok " +
            "video or photo post, a page at a time, in TikTok's ranking. " +
            "Each has its text, language, exact posting time and like " +
            "and reply counts, the commenter's username, name, ID and " +
            "verified badge, and whether the creator pinned, liked or " +
            "wrote it.",
        docsUrl: "https://socialtap.dev/docs/reference/tiktok/comments/",
        categories: ["tiktok"],
        notes: [
            "Private videos and videos with comments off return " +
            "private_or_unavailable.",
            "Deleted videos return not_found, but TikTok still serves the " +
            "comments of some deleted videos, and those come back.",
            "TikTok repeats some comments across the first pages of a busy " +
            "video: deduplicate by id.",
            "Replies aren't included; each comment has its reply_count.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/comments" },
    input: { schema: { queryParams: zTiktokCommentsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
