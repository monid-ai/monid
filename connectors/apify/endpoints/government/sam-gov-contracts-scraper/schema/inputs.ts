import { z } from "zod";

/**
 * brandofsacrifice/sam-gov-contracts-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/brandofsacrifice~sam-gov-contracts-scraper/builds/default →
 * actorDefinition.input) on 2026-12-31 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zSamGovContractsScraperBody = z.object({
    "source": z.enum(["both", "usaspending", "worldbank"]).describe(
        "Select USAspending federal awards, World Bank procurement notices, or both.",
    ).optional(),
    "keyword": z.string().describe(
        "Optional keyword filter (e.g. 'cybersecurity', 'cloud', 'solar').",
    ).optional(),
    "minAwardUsd": z.number().describe(
        "Optional floor for USAspending contract awards in USD.",
    ).optional(),
    "maxItems": z.number().int().min(1).max(100).describe(
        "Maximum total records to deliver (1-100).",
    ).optional(),
});
