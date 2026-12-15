import { z } from "zod";
import { zCountry } from "../../../schema/common.ts";

/** cloro POST /v1/monitor/bing request body (OpenAPI mirror). */
export const zBingBody = z.strictObject({
    query: z.string().min(1).max(3_500).describe(
        "The Bing search query. cloro trims it and counts its length after " +
            "URL encoding: at most 3,500, so non-Latin scripts allow fewer " +
            "characters; a longer query is a 400. JSON Schema cannot check " +
            "the encoded length, so this schema caps raw characters only.",
    ),
    country: zCountry.describe(
        "Uppercase ISO 3166-1 alpha-2 country code (for example US). It " +
            "sets Bing's market. Bing Search is not available in CN, KR and " +
            "RU: a 400. The supported set is at GET " +
            "https://api.cloro.dev/v1/countries?model=bing.",
    ),
    pages: z.number().int().min(1).max(10).describe(
        "Result pages to scrape (1-10). Default 1. Each page after the " +
            "first adds 2 credits.",
    ).optional(),
    first: z.number().int().min(1).optional().describe(
        "The result to start at, from 1, such as 11 for the second page. " +
            "Default 1. No extra cost. Bing shows its AI summary only on its " +
            "first page, so there is no AI Overview when first is above 1.",
    ),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a URL to the full HTML of each Bing result page. The " +
                "URLs expire after 24 hours.",
        ),
        aioverview: z.union([
            z.boolean(),
            z.strictObject({
                markdown: z.boolean().optional().describe(
                    "Include the AI Overview as markdown.",
                ),
            }),
        ]).optional().describe(
            "Include the AI Overview, Bing's AI summary at the top of the " +
                "result page. true or an object adds the 2-credit AI " +
                "Overview add-on, also when Bing shows no AI summary.",
        ),
    }).optional(),
});
