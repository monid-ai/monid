import { z } from "zod";

/**
 * fabrikit/farmatodo-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-16 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zFarmatodoScraperOutputItem = z.object({
    id: z.string().optional(),
    store: z.string().optional(),
    country: z.string().optional(),
    currency: z.string().optional(),
    sku: z.string().optional(),
    name: z.any().optional(),
    brand: z.any().optional(),
    manufacturer: z.any().optional(),
    presentation: z.any().optional(),
    categoryPath: z.any().optional(),
    categories: z.array(z.string()).optional(),
    url: z.string().optional(),
    image: z.any().optional(),
    price: z.any().optional(),
    minCityPrice: z.any().optional(),
    maxCityPrice: z.any().optional(),
    promoPrice: z.any().optional(),
    promoLabel: z.any().optional(),
    promoEndsAt: z.any().optional(),
    cardPrice: z.any().optional(),
    cardPriceLabel: z.any().optional(),
    discountPercent: z.any().optional(),
    inStock: z.any().optional(),
    storesWithStock: z.any().optional(),
    totalStock: z.any().optional(),
    unitsSold: z.any().optional(),
    gtin: z.any().optional(),
    activeIngredient: z.any().optional(),
    rxRequired: z.any().optional(),
    sanitaryRegistration: z.any().optional(),
    sellerType: z.string().optional(),
    sellerName: z.any().optional(),
    description: z.any().optional(),
    searchKeyword: z.any().optional(),
    scrapedAt: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zFarmatodoScraperOutput = z.array(
    zFarmatodoScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
