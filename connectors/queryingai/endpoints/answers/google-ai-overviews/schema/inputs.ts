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
};

/**
 * querying.ai POST /v1/answers/google-ai-overviews request body mirror.
 * Strict union enforces sending either `query` or a Google search `url`,
 * never neither or both.
 */
export const zGoogleAiOverviewsBody = z.union([
    z.strictObject({
        query: zQuery.describe(
            "Google search query to trigger an AI Overview.",
        ),
        ...sharedFields,
    }),
    z.strictObject({
        url: z.url().describe(
            "Complete google.com/search URL to read instead of query.",
        ),
        ...sharedFields,
    }),
]);
