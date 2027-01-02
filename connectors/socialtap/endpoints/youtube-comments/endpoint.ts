import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeCommentsQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/comments: newest or top first, with likes and reply counts. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Comments",
        summary: "Returns the public top-level comments on a YouTube " +
            "video, short or live replay, a page at a time, newest first " +
            "or in YouTube's Top ranking.",
        description: "Returns the public top-level comments on a YouTube " +
            "video, short or live replay, a page at a time, newest first " +
            "or in YouTube's Top ranking. Each has its text, posting " +
            "time, like and reply counts, the commenter's handle and " +
            "channel, and whether it is pinned, hearted, edited or by " +
            "the creator.",
        docsUrl: "https://socialtap.dev/docs/reference/youtube/comments/",
        categories: ["youtube"],
        notes: [
            "published_at is the latest time YouTube's relative label " +
            'allows ("3 weeks ago": three to four weeks back), listed in ' +
            "approximate_fields.",
            "YouTube rounds like and reply counts above a thousand (4.8K); " +
            "approximate_fields lists them.",
            "author.display_name is null: YouTube shows only the " +
            "commenter's @handle, in author.username.",
            "Comments turned off, a private video or an upcoming premiere " +
            "return private_or_unavailable. A deleted video returns " +
            "not_found.",
            "Replies aren't included: each comment has its " +
            "metrics.reply_count.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/comments" },
    input: { schema: { queryParams: zYoutubeCommentsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
