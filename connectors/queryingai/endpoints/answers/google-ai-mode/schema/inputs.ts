import { z } from "zod";
import {
    brandAnalysisFields,
    zCountry,
    zGoogleGotoMode,
    zHl,
    zLocation,
    zQuery,
    zState,
    zUule,
} from "../../../../schema/common.ts";

/**
 * querying.ai POST /v1/answers/google-ai-mode request body mirror.
 * Accepts either `query` or a complete Google search `url` (mutually
 * exclusive).
 */
export const zGoogleAiModeBody = z.strictObject({
    query: zQuery.optional().describe(
        "Query to ask Google AI Mode. Send query or url, not both.",
    ),
    url: z.url().optional().describe(
        "Complete google.com/search URL to read in AI Mode instead of query. Mutually exclusive with query.",
    ),
    country: zCountry.optional(),
    hl: zHl.optional(),
    state: zState.optional(),
    location: zLocation.optional(),
    uule: zUule.optional(),
    gotoMode: zGoogleGotoMode.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the AI Mode answer formatted as Markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free on Google AI Mode.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
        analysis: z.boolean().optional().describe(
            "Run brand/competitor visibility analysis on the answer. Adds 1 credit.",
        ),
        resolvedPlaces: z.boolean().optional().describe(
            "Resolve mentioned local businesses to Google Place IDs. Adds 1 credit.",
        ),
    }).optional().describe("Optional response fields and add-ons."),
    ...brandAnalysisFields,
});
