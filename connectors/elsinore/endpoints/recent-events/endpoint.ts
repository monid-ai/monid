import { defineEndpoint } from "@shared/core";
import { zEventsOutput } from "../../schema/common.ts";
import { zRecentEventsQueryParams } from "./schema/inputs.ts";

/** `GET https://api.elsinore.app/v1/events` — the cross-store change feed. */
export default defineEndpoint({
    meta: {
        displayName: "Recent TikTok Shop Changes (All Tracked Stores)",
        summary: "Newest timestamped price, promotion, new-listing and " +
            "delisting changes across every tracked US TikTok Shop store.",
        description: "The newest public catalog changes across all tracked " +
            "US TikTok Shop stores from the last 30 days, newest first. " +
            "Each event has its store (seller_id, shop_name, slug), the " +
            "product_id, the kind (new_listing, price_change, " +
            "promo_change, sales_jump, delisted, relisted), detected_at " +
            "and kind-specific data: a price_change carries the sale price " +
            "before and after in cents with the list price and discount on " +
            "both sides; a promo_change lists the badges added and " +
            "removed. Page back with `before` set to the smallest id of " +
            "the previous page. For one store, use " +
            "elsinore#stores/{seller_id}/events.",
        docsUrl: "https://elsinore.app/tiktok-shop-mcp",
        categories: ["tiktok-shop"],
    },
    request: { method: "GET", path: "/events" },
    input: { schema: { queryParams: zRecentEventsQueryParams } },
    output: { schema: zEventsOutput },
});
