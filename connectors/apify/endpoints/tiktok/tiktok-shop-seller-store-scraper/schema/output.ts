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
    record_type: z.any().optional(),
    status: z.any().optional(),
    error_code: z.any().optional(),
    error: z.any().optional(),
    shop_id: z.any().optional(),
    seller_id: z.any().optional(),
    shop_name: z.any().optional(),
    shop_url: z.any().optional(),
    shop_rating: z.any().optional(),
    shop_sold_count: z.any().optional(),
    shop_followers: z.any().optional(),
    shop_followers_count: z.any().optional(),
    shop_video_count: z.any().optional(),
    shop_on_sell_product_count: z.any().optional(),
    shop_review_count: z.any().optional(),
    store_catalog_stats: z.any().optional(),
    product_id: z.any().optional(),
    title: z.any().optional(),
    canonical_url: z.any().optional(),
    source_url: z.any().optional(),
    sale_price: z.any().optional(),
    original_price: z.any().optional(),
    discount_pct: z.any().optional(),
    currency: z.any().optional(),
    sold_count: z.any().optional(),
    estimated_gmv_usd: z.any().optional(),
    rating: z.any().optional(),
    review_count: z.any().optional(),
    sku_id: z.any().optional(),
    sku_count: z.any().optional(),
    total_stock: z.any().optional(),
    skus: z.any().optional(),
    specifications: z.any().optional(),
    primary_image_url: z.any().optional(),
    images: z.any().optional(),
    reviews_sample: z.any().optional(),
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
export const zTiktokShopSellerStoreScraperOutput = z.array(
    zTiktokShopSellerStoreScraperOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
