import { z } from "zod";

/**
 * `POST /v2/web_search` request body: the `WebSearchRequest` schema from
 * the Telnyx OpenAPI spec (team-telnyx/openapi spec3.json, commit
 * 129679f8), optionality only (D25). Strict: the service silently ignores
 * unknown keys (checked live 2026-12-08), so a misspelled filter would
 * otherwise return unfiltered results without an error.
 */
export const zTelnyxWebSearchBody = z.object({
    query: z.string().min(1).max(2000).describe("The search query text."),
    count: z.number().int().min(1).max(100).describe(
        "Number of results to return, 1 to 100. The service returns 10 " +
            "when omitted.",
    ).optional(),
    country: z.string().length(2).describe(
        "Two-letter country code (ISO 3166-1 alpha-2) to bias results, " +
            'e.g. "US".',
    ).optional(),
    safesearch: z.enum(["off", "moderate", "strict"]).describe(
        "Safe search filter level.",
    ).optional(),
    freshness: z.string().max(20).describe(
        "Time window for results. `day`, `week`, `month` and `year` are " +
            "the reliable values; an unrecognized value returns " +
            "unfiltered results rather than an error.",
    ).optional(),
    include_domains: z.array(z.string()).max(50).describe(
        "Restrict results to these bare hostnames, e.g. `arxiv.org`. " +
            "Cannot be combined with `exclude_domains`.",
    ).optional(),
    exclude_domains: z.array(z.string()).max(50).describe(
        "Drop results from these bare hostnames, e.g. `pinterest.com`. " +
            "Cannot be combined with `include_domains`.",
    ).optional(),
    livecrawl: z.boolean().describe(
        "Crawl result pages at query time for fresh content. Slower, and " +
            "more likely to time out (504).",
    ).optional(),
}).strict();
