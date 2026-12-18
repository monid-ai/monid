import { defineEndpoint } from "@shared/core";
import { zResolveQueryParams } from "./schema/inputs.ts";
import { zResolveOutput } from "./schema/output.ts";

/**
 * `GET https://api.elsinore.app/v1/resolve`. An input that names no shop
 * answers 200 with `resolved: false` and a `reason`; only an empty input is
 * a 400.
 */
export default defineEndpoint({
    meta: {
        displayName: "Resolve TikTok Shop Store",
        summary: "Turn a TikTok Shop store or product link, share link, " +
            "@handle or store name into a seller id and tracking status.",
        description: "Resolve a US TikTok Shop store URL, product (PDP) " +
            "URL, short share link, TikTok @handle or tracked store name " +
            "to its numeric seller_id. Returns resolved, seller_id, " +
            "shop_name, slug, tracked (whether Elsinore checks the shop " +
            "daily) and via (how it resolved). For a tracked shop it also " +
            "returns active_products, changes_7d and latest_change_at. An " +
            "input that names no shop answers resolved: false with a " +
            "reason (invalid_url, product_not_tracked, " +
            "short_link_unresolved, unrecognized). Next step: pass " +
            "seller_id to elsinore#stores/{seller_id}/events or " +
            "elsinore#stores/{seller_id}/products.",
        docsUrl: "https://elsinore.app/tiktok-shop-mcp",
        categories: ["tiktok-shop"],
    },
    request: { method: "GET", path: "/resolve" },
    input: { schema: { queryParams: zResolveQueryParams } },
    output: { schema: zResolveOutput },
});
