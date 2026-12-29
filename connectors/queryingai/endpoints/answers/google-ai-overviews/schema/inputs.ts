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
 * querying.ai POST /v1/answers/google-ai-overviews request body mirror.
 * Accepts either `query` or a complete Google search `url` (mutually
 * exclusive; querying.ai returns 422 if neither or both are sent).
 */
export const zGoogleAiOverviewsBody = z.strictObject({
    query: zQuery.optional().describe(
        "Google search query to trigger an AI Overview. Send query or url, not both.",
    ),
    url: z.url().optional().describe(
        "Complete google.com/search URL to read instead of query. Mutually exclusive with query.",
    ),
    country: zCountry.optional(),
    hl: zHl.optional(),
    state: zState.optional(),
    location: zLocation.optional(),
    uule: zUule.optional(),
    gotoMode: zGoogleGotoMode.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the AI Overview formatted as Markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free on Google AI Overviews.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
        analysis: z.boolean().optional().describe(
            "Run brand/competitor visibility analysis on the AI Overview. Adds 1 credit.",
        ),
        resolvedPlaces: z.boolean().optional().describe(
            "Resolve mentioned local businesses to Google Place IDs. Adds 1 credit.",
        ),
    }).optional().describe("Optional response fields and add-ons."),
    ...brandAnalysisFields,
});
