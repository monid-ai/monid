import { defineEndpoint } from "@shared/core";
import { zAnswer, zInstagramReelsSearchPage } from "../../schema/outputs.ts";
import { zInstagramReelsSearchQueryParams } from "./schema/inputs.ts";

/** GET /instagram/reels-search
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search Instagram Reels by Topic",
        summary:
            "Find public Instagram reels about a topic, with author, caption, " +
            "likes and comments.",
        description:
            "Returns public Instagram reels about a topic, about 10 per page: " +
            "caption, author, verified badge, likes, number of comments, " +
            "length, date, hashtags, mentions and place. Instagram offers " +
            "visitors no keyword search of its own, so the reels are found " +
            "with a web search and each one is then read live: the numbers are " +
            "current, but the list is what the web knows, not every reel there " +
            "is. Use it to find reels and creators for a subject.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["instagram", "influencers"],
        notes: [
            "Takes 8 to 20 seconds, longer than the other endpoints.",
            "date_posted is a hint to the search, not a strict filter: check " +
            "createdAt.",
        ],
    },
    request: { method: "GET", path: "/instagram/reels-search" },
    input: { schema: { queryParams: zInstagramReelsSearchQueryParams } },
    output: { schema: zAnswer(zInstagramReelsSearchPage) },
});
