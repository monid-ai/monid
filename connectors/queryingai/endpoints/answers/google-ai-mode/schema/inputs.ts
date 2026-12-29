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

const sharedFields = {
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
};

/**
 * querying.ai POST /v1/answers/google-ai-mode request body mirror.
 * Strict union enforces sending either `query` or a Google search `url`,
 * never neither or both.
 */
export const zGoogleAiModeBody = z.union([
    z.strictObject({
        query: zQuery.describe("Query to ask Google AI Mode."),
        ...sharedFields,
    }),
    z.strictObject({
        url: z.url().describe(
            "Complete google.com/search URL to read in AI Mode instead of query.",
        ),
        ...sharedFields,
    }),
]);
