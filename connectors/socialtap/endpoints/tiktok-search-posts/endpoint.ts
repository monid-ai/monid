import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokSearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/search_posts: videos for a keyword, by country. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Search",
        summary: "Returns TikTok videos for a keyword, a page at a time, " +
            "in TikTok's relevance order for a country.",
        description: "Returns TikTok videos for a keyword, a page at a " +
            "time, in TikTok's relevance order for a country. Each has " +
            "its caption, hashtags, mentions, publish time, duration, " +
            "cover, sound, engagement counts and author with the " +
            "verification badge. Follow up with socialtap#v1/tiktok/post " +
            "for one post in full, socialtap#v1/tiktok/comments for its " +
            "comments and socialtap#v1/tiktok/transcript for its " +
            "transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/tiktok/search-posts/",
        categories: ["tiktok"],
        notes: [
            "Results are TikTok's public Discover page for the keyword. " +
            "Some keywords, popular single words included, have none and " +
            "return an empty page with page.end_reason platform_limit.",
            "TikTok lists a limited number of videos per keyword logged " +
            "out: a walk that reaches it ends with page.end_reason " +
            "platform_limit.",
            "TikTok rounds large view, like, comment and share counts " +
            "(approximate_fields lists them). Save counts are exact.",
            "media[].url is null for videos, because TikTok serves their " +
            "files only with a cookie.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/search_posts" },
    input: { schema: { queryParams: zTiktokSearchPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
