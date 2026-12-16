import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeProfileQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/profile: subscribers, exact view counts and social links. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Channel",
        summary: "Returns a public YouTube channel with its subscriber " +
            "count, exact video and view counts, and its About panel " +
            "links.",
        description: "Returns a public YouTube channel with its subscriber " +
            "count, exact video and view counts, and its About panel " +
            "links. It also has the channel ID, handle, name, " +
            "description, keywords, avatar, banner, verified badge, " +
            "country and join date. Follow up with " +
            "socialtap#v1/youtube/posts for the account's posts.",
        docsUrl: "https://socialtap.dev/docs/reference/youtube/profile/",
        categories: ["youtube"],
        notes: [
            "metrics.follower_count is YouTube's rounded subscriber count " +
            "(in approximate_fields), null when the channel hides it. " +
            "Video and view counts are exact, null for a channel without " +
            "public videos.",
            "created_at is the start of the US Pacific day YouTube shows " +
            "as the join date, in UTC: the channel was created within " +
            "the next 24 hours (in approximate_fields).",
            "is_verified is true for the check mark and for an Official " +
            "Artist Channel's note badge.",
            "YouTube's built-in channels (Music, Sports, Gaming, News, " +
            "Learning, Live, Fashion & Beauty, Shopping) have no badge " +
            "or banner. All but Music return only their header's name " +
            "and avatar.",
            "metrics.following_count and metrics.total_like_count are " +
            "always null: YouTube doesn't show them. Business emails sit " +
            "behind a sign-in and aren't returned.",
            "Terminated and unknown channels, and youtube.com pages that " +
            "aren't channels, return not_found. A merged channel's old " +
            "ID returns the channel it became.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/profile" },
    input: { schema: { queryParams: zYoutubeProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
