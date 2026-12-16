import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zInstagramUserReelsQueryParams } from "./schema/inputs.ts";

/** GET /instagram/user/reels — Instagram User Reels. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram User Reels",
        summary:
            "List the public reels of an Instagram account with captions, play and like counts and video URLs, with paging.",
        description:
            "List the public reels of an Instagram account by username or user ID: reel ID and shortcode, caption, time, play, like and comment counts, duration and video URLs, one page per call with `next_max_id` for the next. Suited to short-video analysis and creator research. For photo and carousel posts use scrappa#instagram/user/posts.",
        docsUrl: "https://scrappa.co/docs/instagram-api/instagram_user_reels",
        categories: ["instagram"],
        notes: [
            "Send either `username` or `user_id`. `max_id` takes the `next_max_id` of the previous page unchanged.",
        ],
    },
    request: { method: "GET", path: "/instagram/user/reels" },
    input: {
        schema: {
            queryParams: z.union([
                zInstagramUserReelsQueryParams.required({ username: true }),
                zInstagramUserReelsQueryParams.required({ user_id: true }),
            ]).describe("Provide at least one of username or user_id."),
        },
    },
});
