import { z } from "zod";

/** `GET /geizhals/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGeizhalsSearchQueryParams = z.object({
    query: z.string().min(1).max(200).describe(
        "Search keyword, e.g. thinkpad.",
    ),
    loc: z.enum(["de", "at", "eu", "pl", "uk"]).describe(
        "Market code: de, at, eu, pl, or uk. Defaults to de.",
    ).optional(),
    lang: z.enum(["de", "en"]).describe(
        "Response language: de or en. Defaults to de.",
    ).optional(),
    page: z.number().int().min(1).max(1000).describe(
        "1-based page number. Defaults to 1.",
    ).optional(),
    pagesize: z.number().int().min(1).max(1000).describe(
        "Results per page, between 1 and 1000. Defaults to 10.",
    ).optional(),
    sort: z.string().max(20).describe(
        "Optional sort key as used by Geizhals (e.g. price). Defaults to relevance.",
    ).optional(),
    category: z.string().max(100).describe(
        "Optional Geizhals category id to constrain results.",
    ).optional(),
    manufacturer: z.string().max(100).describe(
        "Optional manufacturer id to constrain results.",
    ).optional(),
}).strict();
