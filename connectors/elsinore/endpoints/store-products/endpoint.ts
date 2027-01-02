import { defineEndpoint } from "@shared/core";
import {
    zStoreProductsPathParams,
    zStoreProductsQueryParams,
} from "./schema/inputs.ts";
import { zStoreProductsOutput } from "./schema/output.ts";

/** `GET https://api.elsinore.app/v1/stores/{seller_id}/products`. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Shop Store Products",
        summary: "Active products of a tracked US TikTok Shop store by " +
            "newest, fastest-selling or most sold.",
        description: "List a tracked US TikTok Shop store's active " +
            "products, sorted by new (newest first seen), rising (highest " +
            "recent units-sold per day, from the public sold counter " +
            "between checks) or sold (highest public sold count). Each " +
            "product has its title, URL, sale and list price in cents, " +
            "discount, promotion badges, public sold count, rating, " +
            "review count, first_seen_at and daily_rate. Get seller_id " +
            "from elsinore#resolve. A store Elsinore does not track " +
            "returns an empty list.",
        docsUrl: "https://elsinore.app/tiktok-shop-mcp",
        categories: ["tiktok-shop"],
    },
    request: { method: "GET", path: "/stores/{seller_id}/products" },
    input: {
        schema: {
            pathParams: zStoreProductsPathParams,
            queryParams: zStoreProductsQueryParams,
        },
    },
    output: { schema: zStoreProductsOutput },
});
