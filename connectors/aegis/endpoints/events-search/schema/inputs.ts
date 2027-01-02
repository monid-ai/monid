import { z } from "zod";
import { zAegisFilters } from "../../../schema/filters.ts";

/** POST /events/search body — the vendor mirror of `SearchRequest`. */
export const zAegisSearchBody = z.object({
    ...zAegisFilters,
    query: z.string().max(500).describe(
        "What happened, as one English sentence shaped like the stored " +
            "events: 'In <place>, <who> <did what>, <result>.' Ranks by " +
            "meaning. Other languages and short phrases are rewritten first " +
            "(slower). Omit to list by filters only.",
    ).optional(),
    keywords: z.string().max(200).describe(
        "Exact names to match literally (organisation, person, place), " +
            "e.g. 'NATO'. Alone, it lists matches newest first; with query, " +
            "it boosts literal matches in the ranking.",
    ).optional(),
    sort: z.enum(["relevance", "recency", "importance"]).describe(
        "Default: relevance when query or keywords are given, else recency.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Results per page, 1-100 (default 20).",
    ).optional(),
    cursor: z.string().max(500).describe(
        "next_cursor from the previous page.",
    ).optional(),
}).strict();
