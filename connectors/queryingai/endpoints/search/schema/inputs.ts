import { z } from "zod";
import { zCountry } from "../../../schema/common.ts";

/** querying.ai POST /v1/search request body mirror. */
export const zWebSearchBody = z.strictObject({
    query: z.string().min(1).max(400).describe(
        "Web search query (1–400 characters). Supports site:, -site:, after:YYYY-MM-DD and before:YYYY-MM-DD operators.",
    ),
    type: z.enum(["standard", "pro"]).optional().describe(
        'Search tier: "standard" (0.5 credits; fast text-ranked retrieval) or "pro" (2 credits; multi-engine search with LLM passage selection).',
    ),
    numResults: z.number().int().min(1).max(10).optional().describe(
        "Number of results to return (1–10; default 5).",
    ),
    contents: z.strictObject({
        text: z.union([
            z.literal(true),
            z.strictObject({
                maxCharacters: z.number().int().min(200).max(10_000).optional()
                    .describe(
                        "Maximum characters of extracted page text per result (200–10,000; default 2,000).",
                    ),
            }),
        ]).optional().describe(
            "Page text extraction config: true or { maxCharacters }.",
        ),
    }).optional().describe("Optional content extraction settings per result."),
    userLocation: zCountry.optional().describe(
        "Two-letter ISO country code for localized results (e.g. US, GB, KR).",
    ),
    source: z.enum(["bing", "google", "naver"]).optional().describe(
        "Pin search to one engine (bing, google or naver); omit to auto-route.",
    ),
    includeDomains: z.array(z.string().min(1).max(253)).max(20).optional()
        .describe("Only return results from these hostnames (up to 20)."),
    excludeDomains: z.array(z.string().min(1).max(253)).max(20).optional()
        .describe("Exclude results from these hostnames (up to 20)."),
});
