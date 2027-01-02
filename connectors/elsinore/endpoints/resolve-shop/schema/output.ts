import { z } from "zod";

/** The 200 body of GET /v1/resolve: resolved or not, never an error. */
export const zResolveOutput = z.object({
    resolved: z.boolean().describe("Whether the input named a shop."),
    seller_id: z.string().optional().describe("TikTok Shop seller id."),
    slug: z.string().nullable().optional().describe(
        "Store slug on elsinore.app, when tracked.",
    ),
    shop_name: z.string().nullable().optional(),
    tracked: z.boolean().optional().describe(
        "Whether Elsinore checks this shop; only tracked shops have history.",
    ),
    via: z.string().optional().describe(
        "How it resolved: shop_url, product_url, short_link or shop_name.",
    ),
    product_id: z.string().optional().describe(
        "The product id, when the input was a product link.",
    ),
    product_title: z.string().nullable().optional(),
    active_products: z.number().int().optional().describe(
        "Active products in the store's catalog (tracked shops only).",
    ),
    changes_7d: z.number().int().optional().describe(
        "Public changes recorded in the last 7 days (tracked shops only).",
    ),
    latest_change_at: z.string().nullable().optional().describe(
        "UTC time of the newest public change (tracked shops only).",
    ),
    reason: z.string().optional().describe(
        "Why it did not resolve: invalid_url, product_not_tracked, " +
            "short_link_unresolved or unrecognized.",
    ),
    hint: z.string().optional().describe(
        "profile_url when the input looked like a TikTok @handle.",
    ),
});
