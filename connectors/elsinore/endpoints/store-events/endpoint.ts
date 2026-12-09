import { defineEndpoint } from "@shared/core";
import { zEventsOutput } from "../../schema/common.ts";
import {
    zStoreEventsPathParams,
    zStoreEventsQueryParams,
} from "./schema/inputs.ts";

/** `GET https://api.elsinore.app/v1/stores/{seller_id}/events`. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Shop Store Change History",
        summary: "Timestamped price, promotion, new-listing and delisting " +
            "changes for one tracked US TikTok Shop store.",
        description: "The public catalog changes Elsinore recorded for one " +
            "tracked US TikTok Shop store in the last 30 days, newest " +
            "first. Each event has the product_id, the kind (new_listing, " +
            "price_change, promo_change, sales_jump, delisted, relisted), " +
            "detected_at and kind-specific data: a price_change carries " +
            "the sale price before and after in cents with the list price " +
            "and discount on both sides; a promo_change lists the badges " +
            "added and removed. Get seller_id from elsinore#resolve. A " +
            "store Elsinore does not track returns an empty list. Page back " +
            "with `before` set to the smallest id of the previous page.",
        docsUrl: "https://elsinore.app/tiktok-shop-mcp",
        categories: ["tiktok-shop"],
    },
    request: { method: "GET", path: "/stores/{seller_id}/events" },
    input: {
        schema: {
            pathParams: zStoreEventsPathParams,
            queryParams: zStoreEventsQueryParams,
        },
    },
    output: { schema: zEventsOutput },
});
