import { defineEndpoint } from "@shared/core";
import { zBlueskySearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /bluesky/search-posts — Bluesky Post Search. */
export default defineEndpoint({
    meta: {
        displayName: "Bluesky Post Search",
        summary:
            "Search public Bluesky posts by keyword with author, hashtag, language, domain, time and media filters.",
        description:
            "Search public Bluesky posts by text. Filter by author, hashtag, mention, language, linked domain or URL, time window, media, video and replies, and sort by top or recent. Each hit has the post URI, author, text and record, the like, repost, reply and quote counts and the creation time, with a cursor for the next page and the total hits. Suited to social listening on Bluesky.",
        docsUrl: "https://scrappa.co/docs/bluesky-api/bluesky_search_posts",
        categories: ["social-media"],
        notes: [
            "Use `version=v2` with `query` (default, the richest filters, sort top or recent) or `version=v1` with `q`. Array filters repeat the key, for example `hashtags[]=ai&hashtags[]=news`. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page.",
            "Each generation reads its own query key and its own filters, and the vendor answers 422 for the other one's keys: v1 needs `q` and rejects `query`, v2 needs `query` (or at least one filter) and rejects `q`. `sort` takes top or recent on v2 and latest or top on v1. `following` is always rejected with 422. `author`, `lang`, `domain`, `url` and `tag[]` are v1 only. The plural filters, `hasMedia`, `hasVideo`, `repliesOnly`, `excludeReplies`, `allTime`, the exclude filters and `queryLanguage`, `threadRootUri` and `replyParentUri` are v2 only. `mentions`, `since` and `until` work on both.",
        ],
    },
    request: { method: "GET", path: "/bluesky/search-posts" },
    input: {
        schema: {
            queryParams: zBlueskySearchPostsQueryParams,
        },
    },
});
