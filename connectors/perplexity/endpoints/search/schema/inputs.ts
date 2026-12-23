import { z } from "zod";

const DATE_FORMAT = "MM/DD/YYYY, e.g. '3/1/2026' or '03/01/2026'.";
// month 1-12, day 1-31, one or two digits each; the vendor still answers
// a calendar-invalid day (02/30) with a 400, which is not billed
const zDate = z.string().regex(
    /^(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])\/\d{4}$/,
);
// the vendor accepts either letter case ('us', 'EN') and answers an
// unknown code with a 400, so the gate checks shape, not the code list
const zCode2 = z.string().regex(/^[A-Za-z]{2}$/);
// the vendor's bound is 8192 UTF-8 bytes; JSON Schema counts characters,
// so this is the closest gate that compiles (a longer multibyte query is
// the vendor's 400, which is not billed)
const zQueryText = z.string().min(1).max(8192);

/**
 * POST /search body, per the Search API reference
 * (https://docs.perplexity.ai/api-reference/search-post, 2026-12-21).
 * Mirror carries optionality only (D25); the price selector default
 * lives at the binding in endpoint.ts.
 *
 * Reject unknown body fields before sending the request. Perplexity
 * accepted an unknown field in the recorded probe.
 * `search_type: "people"` is left out of this change. It bills at the
 * standard Search API rate and allows up to 50 results, so it can follow
 * in its own change. `max_results` carries the vendor's bound for `web`
 * and `fast` (1 to 20; up to 50 is `people` only).
 *
 * `snapshot_as_of` is intentionally NOT EXPOSED. Every usage tier gets 50
 * Time Machine searches in total, not per period
 * (https://docs.perplexity.ai/docs/admin/rate-limits-usage-tiers#time-machine-limits,
 * 2026-12-23), and on a broker one key serves every caller: once the 50
 * are used, each further request answers 429. It can be added when the
 * key has a larger allowance.
 */
export const zPerplexitySearchBody = z.strictObject({
    query: z.union([zQueryText, z.array(zQueryText).min(1).max(5)])
        .describe(
            "One search query, or an array of 1 to 5 queries. Each query " +
                "is 1 to 8192 bytes of UTF-8. `max_results` applies to the " +
                "combined results of all queries.",
        ),
    search_type: z.enum(["web", "fast"]).describe(
        "'web' (default) for general web search, 'fast' for lower-latency " +
            "results in the same format at a lower price.",
    ).optional(),
    max_results: z.number().int().min(1).max(20).describe(
        "Maximum number of results across all queries (1-20). The " +
            "default result limit is 10.",
    ).optional(),
    max_tokens_per_page: z.number().int().min(1).max(1_000_000).describe(
        "Maximum tokens of page text in each result's snippet " +
            "(1 to 1,000,000). Lower values return shorter snippets. " +
            "Does not change the price.",
    ).optional(),
    country: zCode2.describe(
        "ISO 3166-1 alpha-2 country code to bias results, e.g. 'US'.",
    ).optional(),
    latitude: z.number().min(-90).max(90).describe(
        "Latitude of the user's location (-90 to 90), e.g. 37.7749. " +
            "Send together with `longitude`.",
    ).optional(),
    longitude: z.number().min(-180).max(180).describe(
        "Longitude of the user's location (-180 to 180), e.g. -122.4194. " +
            "Send together with `latitude`.",
    ).optional(),
    search_language_filter: z.array(zCode2).max(20).describe(
        "ISO 639-1 language codes to restrict results to (max 20), " +
            "e.g. ['en', 'fr'].",
    ).optional(),
    display_server_time: z.boolean().describe(
        "When true, the response includes `server_time`.",
    ).optional(),
    search_domain_filter: z.array(z.string().max(253)).max(200).describe(
        "Domains or URLs to restrict results to (max 200), without the " +
            "protocol or `www`, e.g. ['nature.com', " +
            "'nature.com/articles']. Prefix an entry with '-' to exclude " +
            "it instead, e.g. ['-pinterest.com'].",
    ).optional(),
    search_recency_filter: z.enum(["hour", "day", "week", "month", "year"])
        .describe("Only return results published within this window.")
        .optional(),
    search_after_date_filter: zDate.describe(
        "Only return results published on or after this date. " + DATE_FORMAT,
    ).optional(),
    search_before_date_filter: zDate.describe(
        "Only return results published before this date. " + DATE_FORMAT,
    ).optional(),
    last_updated_after_filter: zDate.describe(
        "Only return results last updated on or after this date. " +
            DATE_FORMAT,
    ).optional(),
    last_updated_before_filter: zDate.describe(
        "Only return results last updated before this date. " + DATE_FORMAT,
    ).optional(),
});

/** No query parameters: declared so a stray one is INVALID_INPUT. The
 *  engine validates only the input locations a doc declares and forwards
 *  the rest (the channel3 `zNoQuery` precedent,
 *  connectors/channel3/schema/common.ts:314-317). */
export const zPerplexitySearchQuery = z.strictObject({});
