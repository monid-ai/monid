import { defineEndpoint } from "@shared/core";
import { zAnswer, zFacebookPostSearchPage } from "../../schema/outputs.ts";
import { zFacebookPostSearchQueryParams } from "./schema/inputs.ts";

/** GET /facebook/post-search
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search Facebook Posts",
        summary:
            "Search public Facebook posts by keyword, newest or most relevant " +
            "first.",
        description:
            "Returns the public Facebook posts a keyword search finds, 5 or 6 " +
            "per page: each post's text, time, author, reactions, comments and " +
            "shares, photos and videos, the post it shares, the public group " +
            "it was posted in, and whether its text holds every word searched " +
            "(Facebook also lists related posts). Sort by relevance (`top`) or " +
            "`recent`, and keep to a span of days with `date_from` and " +
            "`date_to`. Use it to see what people say about a brand, product " +
            "or topic. It does not read private groups or personal timelines. " +
            "To find the Pages of a business instead, use " +
            "feedrows#facebook/page-search.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["facebook"],
        notes: [
            "Pages are short (5 or 6 posts). Continue with next_cursor only as " +
            "far as the task needs: each page is one billed call.",
        ],
    },
    request: { method: "GET", path: "/facebook/post-search" },
    input: { schema: { queryParams: zFacebookPostSearchQueryParams } },
    output: { schema: zAnswer(zFacebookPostSearchPage) },
});
