import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zRedditPostCommentsQueryParams } from "./schema/inputs.ts";

/** GET /reddit/post/comments — Reddit Post Comments. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Post Comments",
        summary:
            "Get the comment tree of a Reddit post by ID or URL: text, author, score and replies, with sort and paging.",
        description:
            "Get the comments of one Reddit post by post ID, t3_ fullname or URL: the post summary and the comment tree with ID, author, text, score, creation time, depth and replies, sorted by confidence (default), top, new, controversial, old or Q&A. A `more` cursor continues truncated threads. Suited to sentiment analysis and customer research. Find posts with scrappa#reddit/search/posts.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_post_comments",
        categories: ["reddit"],
        notes: [
            "Send `id` (a post ID such as `1yg0uf4`, a t3_ fullname or a post URL) or the `cursor` of a previous response. Comments are written by the public and can name private people; treat the text as personal data.",
        ],
    },
    request: { method: "GET", path: "/reddit/post/comments" },
    input: {
        schema: {
            queryParams: z.union([
                zRedditPostCommentsQueryParams.required({ id: true }),
                zRedditPostCommentsQueryParams.required({ cursor: true }),
            ]).describe("Provide at least one of id or cursor."),
        },
    },
});
