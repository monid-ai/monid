import { defineEndpoint } from "@shared/core";
import { zBlueskyUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /bluesky/user-posts — Bluesky User Posts. */
export default defineEndpoint({
    meta: {
        displayName: "Bluesky User Posts",
        summary:
            "List the posts of a Bluesky account (author feed): text, media, counts, reposts and pinned posts, with paging.",
        description:
            "Get the author feed of a Bluesky account by handle or DID: posts with URI, text, embeds, like, repost, reply and quote counts and time, plus the reposts the account made, filtered to replies, no replies, media-only, links-only or author threads, and optionally with pinned posts. Suited to following public accounts. Opaque cursor paging.",
        docsUrl: "https://scrappa.co/docs/bluesky-api/bluesky_user_posts",
        categories: ["social-media"],
        notes: [
            "`actor` is required. `limit` is 1 to 100 (default 50). `filter` takes posts_with_replies (default), posts_no_replies, posts_with_media, posts_no_media, posts_with_links or posts_and_author_threads. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page.",
        ],
    },
    request: { method: "GET", path: "/bluesky/user-posts" },
    input: {
        schema: {
            queryParams: zBlueskyUserPostsQueryParams,
        },
    },
});
