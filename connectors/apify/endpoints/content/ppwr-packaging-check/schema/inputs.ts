import { z } from "zod";

/**
 * AdmiralCapy/ppwr-packaging-check — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~ppwr-packaging-check/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zPpwrPackagingCheckBody = z.object({
    "packagingItems": z.string().describe(
        "One packaging item per line, each a JSON object. Required keys: packagingId (1 to 100 characters), format, material and weightGrams. Optional keys carry recycled content, metal and PFAS lab results, empty space, the labels and the documents. Empty lines are ignored; a line that is not JSON, misse...",
    ).optional(),
    "csvItems": z.string().describe(
        "One packaging item per CSV row. The first row must name packagingId, format, material and weightGrams; other columns may use any item key, with nested keys written as heavyMetalsMgPerKg.lead and pfas.sumPpb. When both packagingItems and csvItems are given, the JSON lines are read.",
    ).optional(),
    "includePassing": z.boolean().describe(
        "Keep passing checks in each row's findings. False keeps only failures, unknowns and not-applicable entries; the counts and the score always cover every counted check.",
    ).optional(),
});
