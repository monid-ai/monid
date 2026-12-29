import { z } from "zod";
import { zCountry, zQuery, zState } from "../../../../schema/common.ts";

/** querying.ai POST /v1/answers/bing-ai-mode request body mirror. */
export const zBingAiModeBody = z.strictObject({
    query: zQuery.describe(
        "Search query to run on Bing AI Mode (Copilot Search).",
    ),
    country: zCountry.optional(),
    state: zState.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer formatted as Markdown.",
        ),
        citationLinks: z.boolean().optional().describe(
            "Include inline citation links in the answer.",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free on Bing AI Mode.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
        resolvedPlaces: z.boolean().optional().describe(
            "Resolve mentioned local businesses to Google Place IDs. Adds 1 credit.",
        ),
    }).optional().describe("Optional response fields and add-ons."),
});
