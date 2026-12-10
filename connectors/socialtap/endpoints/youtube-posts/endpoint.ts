import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubePostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/posts: videos, shorts and live streams of a channel. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Channel Videos",
        summary: "Returns a public YouTube channel's videos, shorts or " +
            "live streams, a page at a time, newest, oldest or most " +
            "viewed first.",
        description: "Returns a public YouTube channel's videos, shorts or " +
            "live streams, a page at a time, newest, oldest or most " +
            "viewed first. Each has its link, title, thumbnail and view " +
            "count, and videos their length and upload day. The newest " +
            "or most viewed 15 also have exact upload times, likes and " +
            "descriptions, and with fill=true every video has them. " +
            "Follow up with socialtap#v1/youtube/post for one post in " +
            "full, socialtap#v1/youtube/comments for its comments and " +
            "socialtap#v1/youtube/transcript for its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/youtube/posts/",
        categories: ["youtube"],
        notes: [
            "Costs 1 credit per page; with fill=true, 1 more credit per " +
            "started group of 15 videos filled in. max_credits caps the " +
            "charge.",
            "Without fill, beyond the newest or most viewed 15 (every " +
            "upload with sort=oldest), text and metrics.like_count are " +
            "null and shorts' views are rounded (in approximate_fields).",
            "Without fill, beyond those 15, published_at is the last day " +
            "its relative label allows, at midnight UTC (the hour for " +
            "hours), and shorts have neither it nor duration_ms.",
            "Without fill, beyond those 15, a non-English channel's titles " +
            "can be YouTube's English translation. fill=true reads each " +
            "video's own title.",
            "A channel without the tab returns an empty page. A tab in a " +
            "pasted link is ignored: set tab. With meta.source page, " +
            "only those 15 come back.",
            "since and until are not taken with tab=shorts (the Shorts tab " +
            "shows no upload times): that returns invalid_input.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/posts" },
    input: { schema: { queryParams: zYoutubePostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
