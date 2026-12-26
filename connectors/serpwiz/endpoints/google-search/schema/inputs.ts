import { z } from "zod";

/**
 * `GET /v1/google/search` query params — faithful vendor mirror,
 * optionality only (D25). https://serpwiz.com/docs/google-search
 */
export const zGoogleSearchQueryParams = z.object({
    q: z.string().min(1).max(2048).describe(
        "Search terms, up to 2,048 characters. Supports Google operators " +
            "such as site:, \"exact phrase\" and -exclude. Example: " +
            "'best crm for startups'.",
    ),
    gl: z.string().regex(/^[A-Za-z]{2}$/).optional().describe(
        "Country to search from, as a 2-letter code — sets which " +
            "country's results you get. Example: us, ca, gb, de.",
    ),
    hl: z.string().min(2).optional().describe(
        "Interface language; affects result snippets and labels. " +
            "Example: en, es, fr, de.",
    ),
    page: z.number().int().min(1).max(100).optional().describe(
        "Results page, starting at 1 (vendor default). 10 results per " +
            "page; each page is a separate query.",
    ),
    lr: z.string().regex(/^lang_/).optional().describe(
        "Only return pages in a language. Example: lang_en, lang_fr.",
    ),
    cr: z.string().regex(/^country[A-Z]{2}$/).optional().describe(
        "Only return pages from a country (case-sensitive). Example: " +
            "countryUS, countryCA.",
    ),
    tbs: z.string().min(1).optional().describe(
        "Time and verbatim filters: qdr:h (past hour), qdr:d (24 hours), " +
            "qdr:w (week), qdr:m (month), qdr:y (year), " +
            "cdr:1,cd_min:1/1/2026,cd_max:10/1/2026 (custom M/D/YYYY " +
            "range), li:1 (verbatim).",
    ),
}).strict();
