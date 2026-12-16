import { z } from "zod";

/**
 * fabrikit/portal-inmobiliario-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-16 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zPortalInmobiliarioScraperOutputItem = z.object({
    id: z.any().optional(),
    url: z.any().optional(),
    title: z.any().optional(),
    operation: z.string().optional(),
    propertyType: z.string().optional(),
    isProject: z.any().optional(),
    price: z.any().optional(),
    currency: z.any().optional(),
    priceIsFrom: z.any().optional(),
    bedrooms: z.any().optional(),
    bedroomsMax: z.any().optional(),
    bathrooms: z.any().optional(),
    bathroomsMax: z.any().optional(),
    parkingLots: z.any().optional(),
    totalAreaM2: z.any().optional(),
    totalAreaM2Max: z.any().optional(),
    usefulAreaM2: z.any().optional(),
    usefulAreaM2Max: z.any().optional(),
    address: z.any().optional(),
    neighborhood: z.any().optional(),
    comuna: z.any().optional(),
    region: z.any().optional(),
    latitude: z.any().optional(),
    longitude: z.any().optional(),
    photos: z.any().optional(),
    publishedAgo: z.any().optional(),
    publishedAt: z.any().optional(),
    sellerName: z.any().optional(),
    sellerType: z.any().optional(),
    condition: z.any().optional(),
    commonExpenses: z.any().optional(),
    attributes: z.any().optional(),
    description: z.any().optional(),
    scrapedAt: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zPortalInmobiliarioScraperOutput = z.array(
    zPortalInmobiliarioScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
