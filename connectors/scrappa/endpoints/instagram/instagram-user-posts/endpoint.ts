import { defineEndpoint } from "@shared/core";
import { zInstagramUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /instagram/user/posts — Instagram User Posts. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram User Posts",
        summary:
            "List the latest posts of a public Instagram account: caption, hashtags, media, like and comment counts, with paging.",
        description:
            "List the posts of a public Instagram account, newest first: post ID and shortcode, media type, caption, hashtags, time, like and comment counts, play and view counts for videos and the media URLs, one page of about 12 per call. `next_max_id` pages on. Suited to content analysis and competitor tracking. Get the comments with scrappa#instagram/post/comments.",
        docsUrl: "https://scrappa.co/docs/instagram-api/instagram_user_posts",
        categories: ["instagram"],
        notes: [
            "`username` is required, without the @. `max_id` takes the `next_max_id` of the previous page unchanged.",
            "Media URLs are signed CDN links that expire.",
        ],
    },
    request: { method: "GET", path: "/instagram/user/posts" },
    input: {
        schema: {
            queryParams: zInstagramUserPostsQueryParams,
        },
    },
});
