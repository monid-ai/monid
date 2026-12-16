import { z } from "zod";

/**
 * fabrikit/kickstarter-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/fabrikit~kickstarter-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zKickstarterScraperBody = z.object({
    query: z.string().describe(
        "Keyword search over project titles and blurbs (e.g. `board game`, `e-bike`, `mechanical keyboard`). Leave empty to browse everything.",
    ).optional(),
    categories: z.array(
        z.enum([
            "art",
            "comics",
            "crafts",
            "dance",
            "design",
            "fashion",
            "film_video",
            "food",
            "games",
            "journalism",
            "music",
            "photography",
            "publishing",
            "technology",
            "theater",
        ]),
    ).describe(
        "Top-level Kickstarter categories (OR-ed). Leave empty for all categories.",
    ).optional(),
    // curated: json editor — items are numeric Kickstarter category
    // ids (the field's own examples); the item type is unpublished
    categoryIds: z.array(z.number().int()).describe(
        "Kickstarter category or sub-category ids, e.g. `[28]` = Product Design, `[34]` = Tabletop Games. Added to the categories above.",
    ).optional(),
    state: z.enum([
        "live",
        "successful",
        "failed",
        "canceled",
        "upcoming",
        "all",
    ]).describe("Which projects to list. `all` includes every state.")
        .optional(),
    sort: z.enum([
        "magic",
        "newest",
        "oldest",
        "end_date",
        "popularity",
        "most_funded",
        "most_backed",
    ]).describe("Ordering of the results.").optional(),
    staffPicksOnly: z.boolean().describe(
        "Only projects marked `Project We Love`.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    countries: z.array(z.string()).describe(
        "2-letter country codes of the project's origin (`US`, `GB`, `DE`...). Applied while reading results, so very narrow filters need more requests.",
    ).optional(),
    minPercentFunded: z.number().describe(
        "Keep only projects funded at least this much (100 = reached its goal).",
    ).optional(),
    minBackers: z.number().int().min(0).describe(
        "Keep only projects with at least this many backers.",
    ).optional(),
    maxItems: z.number().int().min(1).max(50000).describe(
        "Stop after this many projects. One search yields up to 2,400 projects (200 pages of 12); larger runs are split automatically by category and sort order.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Apify datacenter proxy by default; the Actor switches to residential proxies by itself if Kickstarter's Cloudflare blocks it.",
    ).optional(),
});
