import { z } from "zod";
import { zCountry, zLocation, zPrompt } from "../../../../schema/common.ts";

/** querying.ai POST /v1/answers/bing-copilot request body mirror. */
export const zBingCopilotBody = z.strictObject({
    prompt: zPrompt.describe("Prompt to send to Microsoft Copilot."),
    country: zCountry.optional(),
    location: zLocation.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer formatted as Markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Adds 0.25 credits.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
        resolvedPlaces: z.boolean().optional().describe(
            "Resolve mentioned local businesses to Google Place IDs. Adds 1 credit.",
        ),
    }).optional().describe("Optional response fields and add-ons."),
});
