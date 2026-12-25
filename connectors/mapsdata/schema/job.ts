import { z } from "zod";

/** Shared public job identifier returned by both paid submit endpoints. */
export const zLeadListPathParams = z.object({
    lead_list_id: z.uuid().describe(
        "Mapsdata job id returned as `lead_list_id` by a discovery or enrichment submit.",
    ),
});

export const zResultsQueryParams = z.object({
    page: z.number().int().min(1).optional().describe(
        "One-based result page. Defaults to 1.",
    ),
    page_size: z.number().int().min(1).max(500).optional().describe(
        "Results per page (1-500). Defaults to 100.",
    ),
});
