import { z } from "zod";
import {
    brandAnalysisFields,
    zCountry,
    zLocation,
    zPrompt,
    zState,
} from "../../../../schema/common.ts";

/** querying.ai POST /v1/answers/gemini request body mirror. */
export const zGeminiBody = z.strictObject({
    prompt: zPrompt.describe("Prompt to send to Gemini."),
    country: zCountry.optional(),
    state: zState.optional(),
    location: zLocation.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer formatted as Markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free on Gemini.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the compacted raw upstream response payload.",
        ),
        searchQueries: z.boolean().optional().describe(
            "Include Gemini's generated Google search queries.",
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
