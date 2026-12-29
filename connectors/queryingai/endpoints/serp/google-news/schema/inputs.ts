import { z } from "zod";
import { zCountry, zHl, zQuery } from "../../../../schema/common.ts";

/** querying.ai POST /v1/serp/google/news request body mirror. */
export const zGoogleNewsBody = z.strictObject({
    query: zQuery.describe("Google News search query."),
    country: zCountry.optional(),
    pages: z.number().int().min(1).max(10).optional().describe(
        "Number of Google News pages to read (1–10, ~10 articles per page). Costs 1 credit per page.",
    ),
    device: z.enum(["desktop", "mobile", "android"]).optional().describe(
        "Device profile (default desktop).",
    ),
    hl: zHl.optional(),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
    }).optional().describe("Optional response fields."),
});
