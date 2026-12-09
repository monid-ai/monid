import { z } from "zod";

/**
 * studio001/tiktok-shop-seller-store-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zTiktokShopSellerStoreScraperOutputItem = z.object({
    record_type: z.string().optional(),
    status: z.string().optional(),
    error_code: z.string().optional(),
    error: z.string().optional(),
    shop_id: z.string().optional(),
    seller_id: z.string().optional(),
    shop_name: z.string().optional(),
    shop_url: z.string().optional(),
    shop_rating: z.number().optional(),
    shop_sold_count: z.number().int().optional(),
    shop_followers: z.number().int().optional(),
    shop_followers_count: z.number().int().optional(),
    shop_video_count: z.number().int().optional(),
    shop_on_sell_product_count: z.number().int().optional(),
    shop_review_count: z.number().int().optional(),
    store_catalog_stats: z.record(z.string(), z.any()).optional(),
    product_id: z.string().optional(),
    title: z.string().optional(),
    canonical_url: z.string().optional(),
    source_url: z.string().optional(),
    sale_price: z.number().optional(),
    original_price: z.number().optional(),
    discount_pct: z.number().optional(),
    currency: z.string().optional(),
    sold_count: z.number().int().optional(),
    estimated_gmv_usd: z.number().optional(),
    rating: z.number().optional(),
    review_count: z.number().int().optional(),
    sku_id: z.string().optional(),
    sku_count: z.number().int().optional(),
    total_stock: z.number().int().optional(),
    skus: z.array(z.any()).optional(),
    specifications: z.record(z.string(), z.any()).optional(),
    primary_image_url: z.string().optional(),
    images: z.array(z.any()).optional(),
    reviews_sample: z.array(z.any()).optional(),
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
export const zTiktokShopSellerStoreScraperOutput = z.array(
    zTiktokShopSellerStoreScraperOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
