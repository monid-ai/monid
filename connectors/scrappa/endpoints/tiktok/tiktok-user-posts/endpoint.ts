import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zTiktokUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/posts — TikTok User Videos. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Videos",
        summary:
            "List the latest public videos of a TikTok account with captions, play, like, comment and share counts and playback links.",
        description:
            "List the public videos of a TikTok account by username or user ID: video ID, caption, cover image, duration, play and download links, music, hashtags and the play, like, comment, share and collect counts of each video. One call returns one page; the response carries a cursor and a hasMore flag for the next page. Suited to content analysis, competitor tracking and trend research. Get the comments of one video with scrappa#tiktok/comments/list and its transcript with scrappa#tiktok/transcript.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_user_posts",
        categories: ["tiktok"],
        notes: [
            "Send either `unique_id` or `user_id`. `count` sets the page size. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page.",
            "Each video has a `video_id`; the video URL is `https://www.tiktok.com/@<unique_id>/video/<video_id>`. Playback links are signed and expire.",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/posts" },
    input: {
        schema: {
            queryParams: z.union([
                zTiktokUserPostsQueryParams.required({ unique_id: true }),
                zTiktokUserPostsQueryParams.required({ user_id: true }),
            ]).describe("Provide at least one of unique_id or user_id."),
        },
    },
});
