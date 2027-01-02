import { defineEndpoint } from "@shared/core";
import { zAmazonListPage, zAnswer } from "../../schema/outputs.ts";
import { zAmazonBestsellersQueryParams } from "./schema/inputs.ts";

/** GET /amazon/bestsellers
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Amazon Best Sellers and Ranked Lists",
        summary:
            "Amazon Best Sellers, New Releases, Movers & Shakers and more, for " +
            "any category in 22 stores.",
        description:
            "Returns one page of an Amazon ranked list, 50 products (ranks 1 " +
            "to 50, then 51 to 100): Best Sellers, New Releases, Movers & " +
            "Shakers, Most Wished For or Gift Ideas, for a department or any " +
            "category below it, in 22 country stores. Each product has its " +
            "rank, ASIN, title, price, rating, number of ratings and image; " +
            "Movers & Shakers adds the sales rank now and 24 hours earlier. " +
            "The categories one level below come with the `category` value " +
            "that reads them. Use it for product research and category " +
            "tracking.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["amazon"],
        notes: [
            "Give category for the first page, then cursor for ranks 51 to 100.",
        ],
    },
    request: { method: "GET", path: "/amazon/bestsellers" },
    input: { schema: { queryParams: zAmazonBestsellersQueryParams } },
    output: { schema: zAnswer(zAmazonListPage) },
});
