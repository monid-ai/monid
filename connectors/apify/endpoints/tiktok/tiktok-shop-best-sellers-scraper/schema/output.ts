import { z } from "zod";

/**
 * studio001/tiktok-shop-best-sellers-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zTiktokShopBestSellersScraperOutputItem = z.object({
    record_type: z.any().optional(),
    status: z.any().optional(),
    error_code: z.any().optional(),
    error: z.any().optional(),
    rank_position: z.any().optional(),
    product_id: z.any().optional(),
    title: z.any().optional(),
    canonical_url: z.any().optional(),
    source_url: z.any().optional(),
    source_type: z.any().optional(),
    target_query: z.any().optional(),
    category_id: z.any().optional(),
    category_name: z.any().optional(),
    category_path: z.any().optional(),
    price_usd: z.any().optional(),
    sale_price: z.any().optional(),
    original_price: z.any().optional(),
    discount_pct: z.any().optional(),
    currency: z.any().optional(),
    sold_count: z.any().optional(),
    estimated_gmv_usd: z.any().optional(),
    sales_velocity_tier: z.any().optional(),
    ai_ugc_category_tier: z.any().optional(),
    rating: z.any().optional(),
    review_count: z.any().optional(),
    seller_id: z.any().optional(),
    shop_name: z.any().optional(),
    shop_logo_url: z.any().optional(),
    sku_id: z.any().optional(),
    primary_image_url: z.any().optional(),
    images: z.any().optional(),
    bind_video_id: z.any().optional(),
    bind_video_author_id: z.any().optional(),
    bind_video_play_count: z.any().optional(),
    bind_video_like_count: z.any().optional(),
    bind_video_upload_time: z.any().optional(),
    region: z.any().optional(),
    extracted_at: z.any().optional(),
    idempotency_key: z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zTiktokShopBestSellersScraperOutput = z.array(
    zTiktokShopBestSellersScraperOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
