import { z } from "zod";

/**
 * `GET /search?engine=google` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google (D25).
 */
export const zQuery = z.object({
    q: z.string().optional().describe(
        "The search query, required unless kgmid is set; Google operators such as site: and inurl: work.",
    ),
    kgmid: z.string().optional().describe(
        "A Knowledge Graph entity id, instead of q.",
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
    latitude: z.number().min(-90).max(90).optional().describe(
        "Latitude of the search location, in decimal degrees (-90 to 90). Use with `longitude`. Cannot be combined with `location` or `uule`.",
    ),
    longitude: z.number().min(-180).max(180).optional().describe(
        "Longitude of the search location, in decimal degrees (-180 to 180). Use with `latitude`. Cannot be combined with `location` or `uule`.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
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
    safe: z.enum(["active", "blur", "off"]).optional().describe(
        "SafeSearch: active, blur (default) or off.",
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
    time_period_min: z.string().optional().describe(
        "The start of the time period. It could be used in combination with the time_period_max parameter.",
    ),
    time_period_max: z.string().optional().describe(
        "The end of the time period. It could be used in combination with the time_period_min parameter.",
    ),
    page: z.number().int().min(1).optional().describe(
        "1-based page of ten results; the only way to get more results.",
    ),
    optimization_strategy: z.enum(["performance", "ads"]).optional().describe(
        "Performance (default), or ads to catch more ads at the cost of slower answers.",
    ),
    verbatim: z.enum(["true"]).optional().describe(
        "True searches the exact words with no spelling, synonym or stemming changes, and ignores time filters.",
    ),
}).strict();
