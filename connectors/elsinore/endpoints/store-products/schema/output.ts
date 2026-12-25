import { z } from "zod";

/** One active product in a tracked store's catalog. */
export const zProduct = z.object({
    product_id: z.string(),
    title: z.string().nullable(),
    url: z.string().nullable(),
    image_url: z.string().nullable().optional(),
    sale_price_cents: z.number().int().nullable().describe(
        "Current sale price in US cents.",
    ),
    origin_price_cents: z.number().int().nullable().describe(
        "List (strikethrough) price in US cents.",
    ),
    discount: z.string().nullable().describe("Discount label, e.g. '34%'."),
    labels: z.array(z.string()).describe(
        "Promotion badges shown on the listing.",
    ),
    sold_count: z.number().int().nullable().describe(
        "Public units-sold counter as the storefront shows it.",
    ),
    rating: z.number().nullable(),
    review_count: z.number().int().nullable(),
    first_seen_at: z.string().nullable(),
    sold_checked_at: z.string().nullable(),
    daily_rate: z.number().nullable().describe(
        "Recent units-sold per day, from the change in the public sold " +
            "counter between checks; null until there are two readings.",
    ),
});

export const zStoreProductsOutput = z.object({
    products: z.array(zProduct),
});
