import { z } from "zod";
import {
    zCountries,
    zLanguages,
    zList,
    zNotCountries,
    zNotLanguages,
    zNotSources,
    zSources,
} from "../../../schema/common.ts";

const zSearchIn = z.enum([
    "title",
    "body",
    "title_body",
    "summary",
    "title_translated",
    "body_translated",
    "title_body_translated",
    "summary_translated",
]);

/**
 * `GET /news-api/articles` query parameters (OpenAPI v1.3.14, read
 * 2026-12-04). Faithful mirror: optionality only, the vendor's defaults
 * stated in each describe. No field selects the price (5 credits per page
 * whatever its size), so nothing is defaulted at the binding.
 */
export const zArticlesQueryParams = z.object({
    q: z.string().min(1).describe(
        "The boolean query: `AND`, `OR`, `NOT` (upper case), parentheses, " +
            '`"exact phrases"`, `+must`, `-mustnot`, `wild*cards`, ' +
            '`NEAR("a", "b", 5)` (words within 5 of each other) and ' +
            "`MULTIPLE(term, 2)` (the term at least twice).",
    ),
    search_in: z.array(zSearchIn).min(1).max(2).describe(
        "Where `q` is searched (at most 2): `title`, `body`, `title_body` " +
            "(default), `summary`, or the same on the English translation " +
            "(`title_translated`, `body_translated`, " +
            "`title_body_translated`, `summary_translated`).",
    ).optional(),
    from_date: z.string().min(1).describe(
        "Start of the window: ISO 8601 (`2026-10-03`, " +
            "`2026-10-03T14:00:00`, UTC unless an offset is given) or a " +
            "phrase such as `7 days ago`. Default: midnight 7 days ago. Up " +
            "to 365 days back; an earlier start is cut and the response " +
            "says `window.clamped`. A date without a time is the start of " +
            "that day.",
    ).optional(),
    to_date: z.string().min(1).describe(
        "End of the window, same formats. A date without a time is the end " +
            "of that day. Default: now, returned in `window.to`: send it " +
            "back as `to_date` when paging so every page covers the same " +
            "articles.",
    ).optional(),
    sources: zSources.optional(),
    not_sources: zNotSources.optional(),
    predefined_sources: zList.describe(
        "Only the best-ranked publishers of a country or of the world: " +
            "`top <n> <country code>` or `top <n> global`, e.g. " +
            "`top 100 US`.",
    ).optional(),
    languages: zLanguages.optional(),
    not_languages: zNotLanguages.optional(),
    countries: zCountries.optional(),
    not_countries: zNotCountries.optional(),
    sort_by: z.enum(["published_at", "-published_at", "relevancy", "rank"])
        .describe(
            "`published_at` (default) newest first, `-published_at` oldest " +
                "first, `relevancy` best match first, `rank` best-ranked " +
                "publisher first.",
        ).optional(),
    page: z.number().int().min(1).max(1000).describe(
        "Page number, from 1 (default 1). `page` x `page_size` is at most " +
            "1,000; a request past that is a 422.",
    ).optional(),
    page_size: z.number().int().min(1).max(100).describe(
        "Articles per page, 1 to 100 (default 100). The price is per page " +
            "whatever its size, so `page_size: 1` reads `total_hits` as a " +
            "count at the same price.",
    ).optional(),
    ranked_only: z.boolean().describe(
        "Only articles from publishers that have a traffic rank (default " +
            "false).",
    ).optional(),
    robots_compliant: z.boolean().describe(
        "`true` returns only articles whose publisher's robots.txt " +
            "permitted extraction, `false` all the others. Unset: no filter.",
    ).optional(),
    from_rank: z.number().int().min(1).max(999999).describe(
        "Only publishers ranked at this position or lower (a larger " +
            "number); 1 is the highest-traffic publisher.",
    ).optional(),
    to_rank: z.number().int().min(1).max(999999).describe(
        "Only publishers ranked at this position or better (a smaller " +
            "number).",
    ).optional(),
    word_count_min: z.number().int().min(0).max(1000000).describe(
        "Only articles of at least this many words.",
    ).optional(),
    word_count_max: z.number().int().min(0).max(1000000).describe(
        "Only articles of at most this many words.",
    ).optional(),
    exclude_duplicates: z.boolean().describe(
        "Leave out copies of an article that another publisher published " +
            "first (default false).",
    ).optional(),
}).strict();
