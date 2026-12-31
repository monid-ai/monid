import { defineEndpoint } from "@shared/core";
import { zAnswer, zFacebookPageSearchPage } from "../../schema/outputs.ts";
import { zFacebookPageSearchQueryParams } from "./schema/inputs.ts";

/** GET /facebook/page-search
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search Facebook Pages",
        summary:
            "Find Facebook Pages by name or topic, with id, username, link and " +
            "verified badge.",
        description:
            "Returns the Facebook Pages a search finds, in Facebook's order, 7 " +
            "to 12 per page: id, name, username, link, profile picture, " +
            "verified badge and place in the results. Use it to turn a " +
            "business or brand name into its Page, then pass the link or id as " +
            "`url` to feedrows#facebook/ads for the ads that Page runs. It " +
            "returns the match list only, not follower counts or contact " +
            "details.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["facebook"],
        notes: [
            "Facebook ranks partly by where the visitor is, so the order can " +
            "differ from call to call.",
        ],
    },
    request: { method: "GET", path: "/facebook/page-search" },
    input: { schema: { queryParams: zFacebookPageSearchQueryParams } },
    output: { schema: zAnswer(zFacebookPageSearchPage) },
});
