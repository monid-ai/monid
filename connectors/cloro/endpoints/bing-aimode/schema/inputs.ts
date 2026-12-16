import { z } from "zod";
import { zCountry, zState } from "../../../schema/common.ts";

/** cloro POST /v1/monitor/bing/aimode request body (OpenAPI mirror). */
export const zBingAimodeBody = z.strictObject({
    prompt: z.string().min(1).max(3_500).describe(
        "The prompt to send to Bing AI Mode. At most 3,500 characters " +
            "after URL encoding; a longer prompt is a 400. So is one that " +
            "contains 'site:' or 'url:'.",
    ),
    country: zCountry.describe(
        "Uppercase ISO 3166-1 alpha-2 country code for the localized " +
            "response (for example US). Bing AI Mode is not available in CN, " +
            "KR and RU: a 400. The supported set is at GET " +
            "https://api.cloro.dev/v1/countries?model=bing_aimode.",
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
