import { z } from "zod";

/** Shared fragments for the Village endpoint schemas — the vendor mirror
 *  (https://docs.village.ai/api-reference/openapi.json, 2026-12-15). */

/** `mode` of the single-profile reads (enrich person, enrich company,
 *  reverse email lookup), as Village publishes it. */
export const zEnrichMode = z.enum([
    "cached_first",
    "cached_only",
    "realtime_only",
])
    .describe(
        "How to source the data. cached_first (Village's default): the " +
            "profile Village holds if recent, otherwise a live fetch. " +
            "cached_only: never fetch live; 404 when Village holds " +
            "nothing; never billed. " +
            "realtime_only: always fetch live; billed when the fetch " +
            "returns data.",
    );

/** The binding's `mode` for the same three endpoints: the two modes whose
 *  price a response can prove. `cached_first` is left out because nothing
 *  in its answer says whether the profile was fetched live (and billed)
 *  or read from the cache (free). REQUIRED: it is the price selector, so
 *  the caller states it. */
export const zPricedMode = z.enum(["realtime_only", "cached_only"]).describe(
    "realtime_only: fetch the profile live now; billed when it returns " +
        "data. cached_only: answer only from the profiles Village holds; " +
        "never billed; 404 when Village holds nothing for it.",
);

/** A LinkedIn person profile URL. */
export const zPersonLinkedinUrl = z.string().min(1).describe(
    "LinkedIn person profile URL, e.g. https://www.linkedin.com/in/jane-doe.",
);

/** Any URL; Village detects what it points at. */
export const zPersonUrl = z.string().min(1).describe(
    "A URL that identifies the person (Village detects the LinkedIn " +
        "profile in it).",
);

/** The fields both searches share (people and companies). */
export const searchSharedFields = {
    prompt: z.string().min(1).max(50_000).describe(
        "Plain-language search, e.g. 'VP Engineering at Series B " +
            "fintechs in New York'. Optional when filters is sent.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Results per page (1-100; Village's default 25). Billed per " +
            "result returned: 1 credit per 5 results, rounded up.",
    ).optional(),
    cursor: z.union([z.string(), z.record(z.string(), z.any())]).describe(
        "pagination.cursor from the previous page, sent back unchanged " +
            "with the same prompt and filters.",
    ).optional(),
    include_counts: z.enum(["global", "network", "all"]).describe(
        "Count every match, first page only (adds latency); the answer is " +
            "in metadata.counts.",
    ).optional(),
    screening_handoff: z.boolean().describe(
        "Complex searches keep only objective constraints and return the " +
            "subjective ones as metadata.screening_criteria.",
    ).optional(),
    stream: z.boolean().describe(
        "Server-Sent Events streaming of results.",
    ).optional(),
    network_filters: z.record(z.string(), z.any()).describe(
        "Filters on the caller's own network paths and relationships.",
    ).optional(),
    list_filter: z.record(z.string(), z.any()).describe(
        "Search within the caller's saved lists (people_list_id, " +
            "company_list_id).",
    ).optional(),
};

/** The binding's include_counts: the global count only — a network count
 *  would describe the shared key owner's network. */
export const zGlobalCounts = z.enum(["global"]).describe(
    "Send 'global' to also count every match (first page only; adds " +
        "latency). The answer is in metadata.counts.global.",
);
