import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramPostQueryParams } from "./schema/inputs.ts";

/** GET /v1/instagram/post: post, reel or carousel with media, likes and views. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Post",
        summary: "Returns a public Instagram post, reel or carousel with " +
            "its caption, author, media, and like, comment and view " +
            "counts, from its link or shortcode.",
        description: "Returns a public Instagram post, reel or carousel " +
            "with its caption, author, media, and like, comment and view " +
            "counts, from its link or shortcode. You also get hashtags, " +
            "mentions, collaborators, the publish time, and every " +
            "carousel item's image or video with its size, length and " +
            "alt text. Follow up with socialtap#v1/instagram/comments " +
            "for its comments and socialtap#v1/instagram/transcript for " +
            "its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/instagram/post/",
        categories: ["instagram"],
        notes: [
            "view_count covers single videos and reels only: Instagram " +
            "shows no views for photos and carousels.",
            "like_count and view_count are null when the owner hides them, " +
            "and view_count also when Instagram's views can't be read, " +
            "with a partial_data warning.",
            "Share and save counts, is_pinned, sponsorship labels and the " +
            "caption's language are null: Instagram doesn't show them " +
            "logged out.",
            "Private and age-restricted posts return " +
            "private_or_unavailable. Deleted ones return not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/instagram/post" },
    input: { schema: { queryParams: zInstagramPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
