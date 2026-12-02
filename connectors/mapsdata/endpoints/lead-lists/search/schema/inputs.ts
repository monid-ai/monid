import { z } from "zod";

export const zMapsdataSearchBody = z.object({
    name: z.string().trim().min(1).max(200).nullable().optional().describe(
        "Optional name shown in the Mapsdata dashboard.",
    ),
    input: z.object({
        query: z.string().trim().min(1).max(300).describe(
            "Business category or search phrase, such as `dentists`.",
        ),
        location: z.string().trim().min(1).max(300).describe(
            "City, region, country, or Mapsdata location label.",
        ),
        countryCode: z.string().regex(/^[A-Z]{2}$/).nullable().optional()
            .describe("Optional ISO 3166-1 alpha-2 country code."),
        maxResults: z.number().int().min(100).max(700).describe(
            "Maximum businesses to return (100-700); also caps discovery cost.",
        ),
        language: z.string().regex(/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/)
            .optional().describe("Result language. Defaults to `en`."),
        expandNearby: z.boolean().optional().describe(
            "Expand into nearby localities when needed. Defaults to true.",
        ),
    }),
    enrich_contacts: z.boolean().describe(
        "Whether to find business emails, owner emails, and owner phones after discovery.",
    ),
}).strict();
