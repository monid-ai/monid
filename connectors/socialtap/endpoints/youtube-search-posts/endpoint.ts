import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeSearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/search_posts: videos, shorts and live streams by keyword. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Search",
        summary: "Returns the YouTube videos, shorts and live streams that " +
            "match a keyword, across YouTube or in one channel, by best " +
            "match or popularity.",
        description: "Returns the YouTube videos, shorts and live streams " +
            "that match a keyword, across YouTube or in one channel, by " +
            "best match or popularity. Each has its channel, view count, " +
            "upload day, length and, across YouTube, the part of the " +
            "description that matched. Streams on air have no views, " +
            "upload time or length. Follow up with " +
            "socialtap#v1/youtube/post for one post in full, " +
            "socialtap#v1/youtube/comments for its comments and " +
            "socialtap#v1/youtube/transcript for its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/youtube/search-posts/",
        categories: ["youtube"],
        notes: [
            "published_at is the latest time YouTube's relative upload " +
            'label allows (listed in approximate_fields): "1 month ago" ' +
            "means one to two months back. socialtap#v1/youtube/post " +
            "returns the exact time.",
            "text is the description snippet a result shows, so hashtags " +
            "and mentions can miss some. text is null in a channel's " +
            "search and with kind=short.",
            "Words YouTube shows only to signed-in adults return " +
            "private_or_unavailable. With kind=short they return an " +
            "empty page.",
            "A channel that doesn't exist returns not_found. No match, or " +
            "a channel without search (YouTube's Music channel, an " +
            "artist's Topic channel), returns an empty page.",
            "duration is not taken with kind=short or kind=live, and " +
            "author not with kind, duration or sort=popular: those " +
            "combinations return invalid_input.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/search_posts" },
    input: { schema: { queryParams: zYoutubeSearchPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
