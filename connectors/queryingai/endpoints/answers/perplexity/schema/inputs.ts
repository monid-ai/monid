import { z } from "zod";
import {
    brandAnalysisFields,
    zCountry,
    zLocation,
    zPrompt,
} from "../../../../schema/common.ts";

/** querying.ai POST /v1/answers/perplexity request body mirror. */
export const zPerplexityBody = z.strictObject({
    prompt: zPrompt.describe("Prompt to send to Perplexity."),
    country: zCountry.optional(),
    location: zLocation.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer formatted as Markdown.",
        ),
        citationLinks: z.boolean().optional().describe(
            "Render inline citation links in Markdown (requires include.markdown: true).",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Adds 0.25 credits.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
        searchQueries: z.boolean().optional().describe(
            "Include Perplexity's generated search queries.",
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
