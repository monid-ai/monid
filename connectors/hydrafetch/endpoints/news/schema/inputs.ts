import { z } from "zod";
import { zCountry, zDomainList } from "../../../schema/common.ts";

export const zNewsBody = z.object({
    query: z.string().min(1).max(500).describe("What to find news about."),
    limit: z.number().int().min(1).max(50).optional().describe(
        "How many articles to return, newest first. Default 10.",
    ),
    timeRange: z.enum(["hour", "day", "week", "month"]).optional()
        .describe("Only articles published within this window. Default week."),
    maxAge: z.number().int().min(0).optional().describe(
        "Accept a stored answer to the same search no older than this many " +
            "milliseconds.",
    ),
    country: zCountry.optional().describe(
        "ISO 3166 alpha-2 code to lean toward that edition.",
    ),
    includeDomains: zDomainList.optional().describe(
        "Only articles from these sites.",
    ),
    excludeDomains: zDomainList.optional().describe(
        "Drop articles from these sites.",
    ),
}).strict();
