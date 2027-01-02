import { z } from "zod";

/** A TikTok Shop seller id, as Elsinore keys every store. */
export const zSellerId = z.string().regex(/^\d{5,25}$/).describe(
    "Numeric TikTok Shop seller id (5 to 25 digits), as returned by " +
        "elsinore#resolve or elsinore#stores. Example: 7495173442985953451.",
);

/** `limit` on the list endpoints: the vendor caps it at 200 (default 50). */
export const zLimit = z.number().int().min(1).max(200).describe(
    "Maximum number of rows to return, 1 to 200. Vendor default: 50.",
);

/** `before`: keyset cursor over event ids, newest first. */
export const zBefore = z.number().int().min(1).describe(
    "Return only events with an id lower than this, for paging back: pass " +
        "the smallest event `id` of the previous page.",
);

/** The public change kinds. */
export const zEventKind = z.enum([
    "new_listing",
    "price_change",
    "promo_change",
    "sales_jump",
    "delisted",
    "relisted",
]);

/** One public change event. `data` depends on `kind` and is kept open:
 *  price_change carries from_cents/to_cents, origin_from_cents/
 *  origin_to_cents and discount_from/discount_to; promo_change carries
 *  added/removed badge lists; new_listing carries sale_price_cents,
 *  sold_count and image_url; every kind carries title and url. */
export const zEvent = z.object({
    id: z.number().int().describe("Event id; use it as `before` to page."),
    seller_id: z.string().optional().describe(
        "Store seller id (cross-store feed only).",
    ),
    shop_name: z.string().nullable().optional().describe(
        "Store name (cross-store feed only).",
    ),
    slug: z.string().nullable().optional().describe(
        "Store slug on elsinore.app (cross-store feed only).",
    ),
    product_id: z.string().describe("TikTok Shop product id."),
    kind: zEventKind.or(z.string()).describe(
        "new_listing, price_change, promo_change, sales_jump, delisted or " +
            "relisted.",
    ),
    detected_at: z.string().describe(
        "UTC ISO-8601 time Elsinore detected the change.",
    ),
    data: z.record(z.string(), z.unknown()).describe(
        "Kind-specific detail: title and url always; price_change adds " +
            "from_cents, to_cents, origin_from_cents, origin_to_cents, " +
            "discount_from, discount_to; promo_change adds added and " +
            "removed badge lists; new_listing adds sale_price_cents and " +
            "sold_count.",
    ),
});

export const zEventsOutput = z.object({
    events: z.array(zEvent).describe("Newest first."),
});
