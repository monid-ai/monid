import { z } from "zod";

const zPricePoint = z.object({
    at: z.string(),
    sale_price_cents: z.number().int().nullable(),
});

/** One tracked store summary. */
export const zStoreSummary = z.object({
    seller_id: z.string(),
    slug: z.string().nullable(),
    shop_name: z.string().nullable(),
    logo_url: z.string().nullable().optional(),
    store_url: z.string().nullable().optional().describe(
        "The public TikTok Shop storefront URL.",
    ),
    active_products: z.number().int().nullable().optional(),
    first_seen_at: z.string().nullable().optional(),
    last_crawl_at: z.string().nullable().optional().describe(
        "UTC time of the latest check.",
    ),
    last_complete_crawl_at: z.string().nullable().optional().describe(
        "UTC time of the latest check that read the whole catalog.",
    ),
    baseline_done: z.number().int().nullable().optional(),
    public_changes: z.number().int().nullable().optional().describe(
        "Public changes recorded in the 30-day window.",
    ),
    last_public_event: z.object({
        kind: z.string(),
        title: z.string().nullable(),
        detected_at: z.string(),
    }).nullable().optional(),
    last_price_change: z.object({
        product_id: z.string(),
        title: z.string().nullable(),
        url: z.string().nullable(),
        prices: z.array(zPricePoint),
    }).nullable().optional().describe(
        "The newest price change, with that product's price points.",
    ),
    checks_30d: z.array(
        z.object({
            date: z.string(),
            checked: z.boolean(),
            complete: z.boolean(),
            failed: z.boolean(),
            events: z.number().int(),
            public_events: z.number().int(),
        }),
    ).optional().describe("One row per day: whether the check ran."),
});

export const zListStoresOutput = z.object({
    stores: z.array(zStoreSummary),
});
