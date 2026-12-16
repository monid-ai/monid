import { z } from "zod";

/**
 * fabrikit/mercadolibre-autos-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-16 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zMercadolibreAutosScraperOutputItem = z.object({
    id: z.string().optional(),
    url: z.any().optional(),
    title: z.any().optional(),
    country: z.string().optional(),
    make: z.any().optional(),
    model: z.any().optional(),
    version: z.any().optional(),
    year: z.any().optional(),
    price: z.any().optional(),
    currency: z.any().optional(),
    priceUsd: z.any().optional(),
    previousPrice: z.any().optional(),
    mileageKm: z.any().optional(),
    condition: z.any().optional(),
    fuelType: z.any().optional(),
    transmission: z.any().optional(),
    bodyType: z.any().optional(),
    doors: z.any().optional(),
    engine: z.any().optional(),
    color: z.any().optional(),
    traction: z.any().optional(),
    city: z.any().optional(),
    state: z.any().optional(),
    sellerType: z.any().optional(),
    sellerName: z.any().optional(),
    thumbnailUrl: z.any().optional(),
    photoCount: z.any().optional(),
    photos: z.any().optional(),
    publishedAgo: z.any().optional(),
    publishedAt: z.any().optional(),
    attributes: z.any().optional(),
    description: z.any().optional(),
    searchUrl: z.any().optional(),
    scrapedAt: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zMercadolibreAutosScraperOutput = z.array(
    zMercadolibreAutosScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
