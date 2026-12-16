import { z } from "zod";

/**
 * fabrikit/kickstarter-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-16 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zKickstarterScraperOutputItem = z.object({
    id: z.string().optional(),
    slug: z.any().optional(),
    name: z.any().optional(),
    blurb: z.any().optional(),
    url: z.any().optional(),
    category: z.any().optional(),
    categoryId: z.any().optional(),
    parentCategory: z.any().optional(),
    parentCategoryId: z.any().optional(),
    location: z.any().optional(),
    country: z.any().optional(),
    countryName: z.any().optional(),
    currency: z.any().optional(),
    goal: z.any().optional(),
    pledged: z.any().optional(),
    usdPledged: z.any().optional(),
    backersCount: z.any().optional(),
    percentFunded: z.any().optional(),
    state: z.any().optional(),
    staffPick: z.boolean().optional(),
    spotlight: z.boolean().optional(),
    createdAt: z.any().optional(),
    launchedAt: z.any().optional(),
    deadline: z.any().optional(),
    stateChangedAt: z.any().optional(),
    durationDays: z.any().optional(),
    daysLeft: z.any().optional(),
    image: z.any().optional(),
    videoUrl: z.any().optional(),
    scrapedAt: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zKickstarterScraperOutput = z.array(
    zKickstarterScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
