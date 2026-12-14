import { z } from "zod";
import { zCountry, zPrompt, zState } from "../../../schema/common.ts";

/** cloro POST /v1/monitor/meta-ai request body (OpenAPI mirror). */
export const zMetaAiBody = z.strictObject({
    prompt: zPrompt.describe(
        "The prompt to send to Meta AI. At most 10,000 characters.",
    ),
    country: zCountry.describe(
        "Uppercase ISO 3166-1 alpha-2 country code (for example US). Meta " +
            "AI is not available in AF, CN, HT, KH, NC, PF, RU, UA and VE: " +
            "a 400. The supported set is at GET " +
            "https://api.cloro.dev/v1/countries?model=meta_ai.",
    ),
    state: zState.optional(),
    include: z.strictObject({
        markdown: z.boolean().optional().describe(
            "Include the answer as markdown.",
        ),
        html: z.boolean().optional().describe(
            "Include a URL to the full HTML of the response. The URL expires " +
                "after 24 hours.",
        ),
    }).optional(),
});
