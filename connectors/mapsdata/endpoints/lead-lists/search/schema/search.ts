import { z } from "zod";
import { zEnrichmentOptions } from "../../../../schema/billing.ts";

const term = z.string().trim().min(1).max(300);
const matchMode = z.enum(["related", "exact_primary", "broad"]);
const locationIds = z.array(z.number().int().positive()).max(100);

export const zMapsdataSearchBody = z.object({
    name: z.string().trim().min(1).max(200).nullable().optional(),
    categories: z.array(z.union([
        z.object({
            category_key: term,
            match_mode: matchMode.nullable().optional(),
        }).strict(),
        z.object({
            query: term,
            match_mode: z.literal("broad").nullable().optional(),
        }).strict(),
    ])).min(1).max(1000).describe(
        "Use category_key from the category catalog or query for a custom keyword. Catalog terms default to related matching.",
    ),
    location_scope: z.object({
        include: locationIds.min(1).describe(
            "City, region, or country IDs from location browse.",
        ),
        exclude: locationIds.describe(
            "Location IDs to exclude. More specific selections take precedence.",
        ).optional(),
    }).strict(),
    coverage: z.object({
        strategy: z.literal("top_population").optional(),
        cities_per_area: z.number().int().min(1).max(50).describe(
            "Maximum cities sampled per included region or country. Defaults to 50.",
        ).optional(),
    }).strict().optional(),
    max_results: z.number().int().min(100).max(40_000).describe(
        "Maximum unique businesses across the whole job. Check your account limits and preview planned pairs.",
    ).optional(),
    enrich_contacts: z.boolean().describe(
        "Enable contact enrichment. Set false for discovery only.",
    ).optional(),
    enrichment_options: zEnrichmentOptions.optional(),
    language: z.string().regex(/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/)
        .describe("Google Maps result language. Defaults to en.").optional(),
    expand_nearby: z.boolean().nullable().describe(
        "Optional for explicit city selections without exclusions. The vendor defaults this on only for one city.",
    ).optional(),
}).strict();
