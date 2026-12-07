import { z } from "zod";
import {
    zCountries,
    zLanguages,
    zNotCountries,
    zNotLanguages,
    zNotSources,
    zSources,
} from "../../../schema/common.ts";

/**
 * `GET /news-api/search` query parameters (OpenAPI v1.3.14, read
 * 2026-12-04). Faithful mirror: optionality only, the vendor's defaults
 * stated in each describe. `effort` selects the price, so the binding in
 * endpoint.ts applies its documented default.
 *
 * Left out on purpose:
 * - `include` (heavy fields such as entities, sentiment, embedding): it is
 *   for Enterprise accounts only and answers 403 `enterprise_field`
 *   otherwise.
 */
export const zSearchQueryParams = z.object({
    q: z.string().min(1).describe(
        "What to look for: keywords or a plain-language question, in any " +
            "language. Only `NOT` excludes: an upper-case `NOT` (`Apple NOT " +
            'iPhone`, `NOT "model y"`) or a `-` or `!` before a word drops ' +
            "articles whose headline, description or summary mention it. " +
            "`AND`, `OR`, quotes and parentheses are read as ordinary words " +
            "here; use newscatcher#news-api/articles for boolean queries.",
    ),
    effort: z.enum(["low", "medium", "high"]).describe(
        "How much work goes into the ranking, and the price: `low` ranks by " +
            "relevance, publisher authority, coverage and freshness (1 " +
            "credit); `medium` adds a cross-encoder rerank of the top " +
            "stories (5 credits, the default); `high` adds an LLM rerank " +
            "and merges stories about the same event (10 credits).",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Number of articles to return, 1 to 100 (default 20). A plan may " +
            "allow fewer and refuses the request with 403 above it.",
    ).optional(),
    collapse: z.enum(["diverse", "story", "duplicates"]).describe(
        "`diverse` (default) discounts repeated articles of one story, " +
            "`story` keeps one article per story, `duplicates` keeps every " +
            "article.",
    ).optional(),
    sort_by: z.enum(["relevancy", "published_at", "crawled_at"]).describe(
        "`relevancy` (default) best match first; `published_at` or " +
            "`crawled_at` newest first. A date order covers the best " +
            "matches of `q`, not every article of the window.",
    ).optional(),
    search_window: z.string().min(1).describe(
        "How far back to search, from now, on the publication date: a " +
            "number and a unit such as `15m`, `2h`, `1d` or `1w`. From 1 " +
            "minute to 30 days (default 7 days); above 30 days is a 422.",
    ).optional(),
    sources: zSources.optional(),
    languages: zLanguages.optional(),
    countries: zCountries.optional(),
    not_sources: zNotSources.optional(),
    not_languages: zNotLanguages.optional(),
    not_countries: zNotCountries.optional(),
    min_newsrooms: z.number().int().min(0).max(1000).describe(
        "Only stories carried by at least this many newsrooms (default 0).",
    ).optional(),
    content_type: z.enum(["news", "all"]).describe(
        "`news` (default) keeps news reports, analysis and interviews and " +
            "leaves out opinion, press releases, reviews, listicles and " +
            "similar; `all` keeps everything.",
    ).optional(),
}).strict();
