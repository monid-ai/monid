import { z } from "zod";

/**
 * `GET /search?engine=google_news` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-news (D25).
 */
export const zQuery = z.object({
    q: z.string().describe(
        "The search query.",
    ),
    device: z.enum(["desktop", "mobile", "tablet"]).optional().describe(
        "Desktop by default.",
    ),
    location: z.string().optional().describe(
        'City-level origin of the search, e.g. "Austin,Texas,United States"; the most popular match for the name is used.',
    ),
    uule: z.string().optional().describe(
        "Google's encoded location, instead of `location`.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    lr: z.string().optional().describe(
        "Restricts results to languages, e.g. lang_en.",
    ),
    cr: z.string().optional().describe(
        "Restricts results to countries, e.g. countryUS.",
    ),
    nfpr: z.enum(["0", "1"]).optional().describe(
        "1 excludes results from auto-corrected spellings.",
    ),
    filter: z.enum(["0", "1"]).optional().describe(
        "0 turns off Google's duplicate-content and host-crowding filters.",
    ),
    page: z.number().int().min(1).optional().describe(
        "1-based page of results.",
    ),
    time_period: z.enum([
        "last_hour",
        "last_day",
        "last_week",
        "last_month",
        "last_year",
    ]).optional().describe(
        "Restricts results by date.",
    ),
    time_period_min: z.string().regex(
        /^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/\d{4}$/,
    ).optional().describe(
        "Start date for custom time range. Format: MM/DD/YYYY.",
    ),
    time_period_max: z.string().regex(
        /^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/\d{4}$/,
    ).optional().describe(
        "End date for custom time range. Format: MM/DD/YYYY.",
    ),
    sort_by: z.enum(["most_recent"]).optional().describe(
        "Sort order for results.",
    ),
}).strict();
