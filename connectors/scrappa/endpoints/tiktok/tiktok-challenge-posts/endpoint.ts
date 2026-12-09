import { defineEndpoint } from "@shared/core";
import { z } from "zod";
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
            "Send either `challenge_name` (the hashtag without the #) or `challenge_id`. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page. It is a number here, and `cursor` takes the number as it is.",
        ],
    },
    request: { method: "GET", path: "/tiktok/challenges/posts" },
    input: {
        schema: {
            queryParams: z.union([
                zTiktokChallengePostsQueryParams.required({
                    challenge_id: true,
                }),
                zTiktokChallengePostsQueryParams.required({
                    challenge_name: true,
                }),
            ]).describe(
                "Provide at least one of challenge_id or challenge_name.",
            ),
        },
    },
});
