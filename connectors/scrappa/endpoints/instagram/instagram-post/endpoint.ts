import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zInstagramPostQueryParams } from "./schema/inputs.ts";

/** GET /instagram/post — Instagram Post Details. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Post Details",
        summary:
            "Get one Instagram post or reel by URL or shortcode: caption, media, author, location and engagement counts.",
        description:
            "Get the details of one public Instagram post or reel from its URL or shortcode: caption, hashtags, time, like and comment counts, play count for video, every media item of a carousel, author, collaborators, tagged users, location, paid-partnership flag and accessibility caption. Suited to checking a specific post an agent was given. List an account's posts with scrappa#instagram/user/posts.",
        docsUrl: "https://scrappa.co/docs/instagram-api/instagram_post",
        categories: ["instagram"],
        notes: [
            "Send either `url` (`https://www.instagram.com/p/<shortcode>/`) or `shortcode` (for example `DgqSvVqn29N`).",
        ],
    },
    request: { method: "GET", path: "/instagram/post" },
    input: {
        schema: {
            queryParams: z.union([
                zInstagramPostQueryParams.required({ url: true }),
                zInstagramPostQueryParams.required({ shortcode: true }),
            ]).describe("Provide at least one of url or shortcode."),
        },
    },
});
