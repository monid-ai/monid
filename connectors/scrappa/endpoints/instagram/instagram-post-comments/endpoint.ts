import { defineEndpoint } from "@shared/core";
import { zInstagramPostCommentsQueryParams } from "./schema/inputs.ts";

/** GET /instagram/post/comments — Instagram Post Comments. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Post Comments",
        summary:
            "Get the public top-level comments of an Instagram post or reel: text, author, likes and time, with paging.",
        description:
            "Get the public top-level comments of an Instagram post or reel by shortcode: comment ID, text, author username and verified flag, like count and time, about 20 per page, with the comment total and `next_max_id` for the next page. Suited to sentiment analysis and community monitoring. Replies to a comment are not included.",
        docsUrl:
            "https://scrappa.co/docs/instagram-api/instagram_post_comments",
        categories: ["instagram"],
        notes: [
            "`shortcode` comes from the `/p/<shortcode>/` or `/reel/<shortcode>/` URL. `max_id` takes the `next_max_id` of the previous page unchanged.",
            "Comments are written by the public and can hold names, handles or contact details of private people. Treat the text as personal data.",
        ],
    },
    request: { method: "GET", path: "/instagram/post/comments" },
    input: {
        schema: {
            queryParams: zInstagramPostCommentsQueryParams,
        },
    },
});
