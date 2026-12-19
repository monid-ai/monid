import { z } from "zod";
import { zCountry, zDomainList } from "../../../schema/common.ts";

export const zSearchBody = z.object({
    query: z.string().min(1).max(500).describe("What to search the web for."),
    limit: z.number().int().min(1).max(15).optional().describe(
        "How many ranked results to return.",
    ),
    timeRange: z.enum(["day", "week", "month", "year"]).optional()
        .describe("Only results from this recency window."),
    country: zCountry.optional().describe(
        "ISO 3166 alpha-2 code to bias results toward a region.",
    ),
    includeDomains: zDomainList.optional().describe(
        "Only results from these domains.",
    ),
    excludeDomains: zDomainList.optional().describe(
        "Drop results from these domains.",
    ),
}).strict();
