import { defineEndpoint } from "@shared/core";
import { zListStoresQueryParams } from "./schema/inputs.ts";
import { zListStoresOutput } from "./schema/output.ts";

/** `GET https://api.elsinore.app/v1/stores`. */
export default defineEndpoint({
    meta: {
        displayName: "List Tracked TikTok Shop Stores",
        summary: "The US TikTok Shop stores Elsinore tracks, with check " +
            "status and the latest change for each.",
        description: "List the US TikTok Shop stores Elsinore tracks, or " +
            "only the ones named in `ids`. Each store has its seller_id, " +
            "shop_name, slug, public storefront URL, active_products, " +
            "when it was last checked, public_changes in the 30-day " +
            "window, its newest public change, its newest price change " +
            "with that product's price points, and a per-day record of " +
            "the last 30 days of checks. Pass a seller_id to " +
            "elsinore#stores/{seller_id}/events for the full change list.",
        docsUrl: "https://elsinore.app/tiktok-shop-mcp",
        categories: ["tiktok-shop"],
    },
    request: { method: "GET", path: "/stores" },
    input: { schema: { queryParams: zListStoresQueryParams } },
    output: { schema: zListStoresOutput },
});
