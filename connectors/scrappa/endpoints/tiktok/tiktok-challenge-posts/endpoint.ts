import { defineEndpoint } from "@shared/core";
import { zTiktokChallengePostsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/challenges/posts — TikTok Hashtag Videos. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag Videos",
        summary:
            "List the videos of a TikTok hashtag (challenge) by name or ID, with captions, authors and counts.",
        description:
            "List the public videos posted under a TikTok hashtag, called a challenge by TikTok, by challenge name or challenge ID, with an optional region: video ID, caption, author, cover, music and the play, like, comment and share counts, 1 to 50 per page with a cursor. Suited to hashtag campaigns, trend tracking and content discovery. Find what is trending with scrappa#tiktok/trending/hashtags.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_challenges_posts",
        categories: ["tiktok"],
        notes: [
            "Send either `challenge_name` (the hashtag without the #) or `challenge_id`. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page.",
        ],
    },
    request: { method: "GET", path: "/tiktok/challenges/posts" },
    input: {
        schema: {
            queryParams: zTiktokChallengePostsQueryParams,
        },
    },
});
