import { defineEndpoint } from "@shared/core";
import { zTiktokCommentsListQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/comments/list — TikTok Video Comments. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Comments",
        summary:
            "Get the comments of a TikTok video: text, author, like count, reply count and time, with paging.",
        description:
            "Fetch the public comments of a TikTok video by URL: comment ID, text, author nickname and username, like count, reply count, creation time and the total comment count of the video, 20 per page by default (1 to 50). The response carries a cursor and a hasMore flag. Suited to sentiment analysis, audience research and community monitoring. Find videos with scrappa#tiktok/user/posts or scrappa#tiktok/feed/search.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_comments_list",
        categories: ["tiktok"],
        notes: [
            "`url` is a TikTok video URL. `count` is 1 to 50; TikTok serves at least 2 per page, so a count of 1 returns 2 items. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page. It is a number here, and `cursor` takes the number as it is.",
            "Comments are written by the public, so the text can hold names, handles or contact details of private people. Treat it as personal data.",
        ],
    },
    request: { method: "GET", path: "/tiktok/comments/list" },
    input: {
        schema: {
            queryParams: zTiktokCommentsListQueryParams,
        },
    },
});
