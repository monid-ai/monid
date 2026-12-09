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
    record_type: z.string().optional(),
    status: z.string().optional(),
    error_code: z.string().optional(),
    error: z.string().optional(),
    rank_position: z.number().int().optional(),
    product_id: z.string().optional(),
    title: z.string().optional(),
    canonical_url: z.string().optional(),
    source_url: z.string().optional(),
    source_type: z.string().optional(),
    target_query: z.string().optional(),
    category_id: z.string().optional(),
    category_name: z.string().optional(),
    category_path: z.array(z.any()).optional(),
    price_usd: z.number().optional(),
    sale_price: z.number().optional(),
    original_price: z.number().optional(),
    discount_pct: z.number().optional(),
    currency: z.string().optional(),
    sold_count: z.number().int().optional(),
    estimated_gmv_usd: z.number().optional(),
    sales_velocity_tier: z.string().optional(),
    ai_ugc_category_tier: z.string().optional(),
    rating: z.number().optional(),
    review_count: z.number().int().optional(),
    seller_id: z.string().optional(),
    shop_name: z.string().optional(),
    shop_logo_url: z.string().optional(),
    sku_id: z.string().optional(),
    primary_image_url: z.string().optional(),
    images: z.array(z.any()).optional(),
    bind_video_id: z.string().optional(),
    bind_video_author_id: z.string().optional(),
    bind_video_play_count: z.number().int().optional(),
    bind_video_like_count: z.number().int().optional(),
    bind_video_upload_time: z.string().optional(),
    region: z.string().optional(),
    extracted_at: z.string().optional(),
    idempotency_key: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zTiktokShopBestSellersScraperOutput = z.array(
    zTiktokShopBestSellersScraperOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
