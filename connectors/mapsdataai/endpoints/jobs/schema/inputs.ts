import { z } from "zod";

/**
 * `POST /api/v1/jobs` body — the vendor mirror of MapsData's `ScrapeCreate`
 * model (`extra="forbid"`, hence strict). Optionality only; no defaults
 * (design D25). The vendor's own defaults: `country` "us",
 * `include_variants` true, `min_reviews` 0, `dry_run` false.
 *
 * `client_id` and `list_name` are OMITTED on purpose. `client_id` routes a
 * scrape between the clients of a multi-client MapsData workspace, and on the
 * hosted platform there is one workspace with one client, so the field can
 * only ever be wrong. `list_name` is a label in that workspace's dashboard,
 * which no caller sees.
 */
export const zCityRef = z.strictObject({
    city: z.string().min(1).max(80).describe("City name, e.g. 'Austin'."),
    state: z.string().min(1).max(80).describe(
        "Full region name the city is in, e.g. 'Texas'. Not an abbreviation.",
    ),
});

export const zJobsBody = z.strictObject({
    query: z.string().min(1).max(300).describe(
        "One to three comma-separated canonical Google Maps categories, " +
            "e.g. 'Plumber' or 'Plumber, Electrician'. Free text is rejected " +
            "with suggestions; resolve terms with " +
            "mapsdataai#categories/validate first.",
    ),
    country: z.string().describe(
        "One of us, ca, uk, au, eu. The vendor defaults to us.",
    ).optional(),
    states: z.array(z.string().min(1)).max(200).describe(
        "Full region names for the chosen country, e.g. ['Texas']. " +
            "Abbreviations are rejected; mapsdataai#regions lists the exact " +
            "strings. Omit when passing `cities`.",
    ).optional(),
    cities: z.array(zCityRef).max(50).describe(
        "Named cities instead of whole regions, up to 50.",
    ).optional(),
    total_limit: z.number().int().min(1).describe(
        "How many leads to scrape, counted in the unit `limit_basis` sets. " +
            "Capped by the account's per-scrape ceiling.",
    ),
    limit_basis: z.enum(["emails", "rows"]).describe(
        "What `total_limit` counts. 'emails': the scrape stops once it has " +
            "found `total_limit` leads with an email. 'rows': it stops at " +
            "`total_limit` leads, with or without an email. Only leads with " +
            "an email are billed either way.",
    ).optional(),
    max_emails_per_company: z.number().int().min(1).describe(
        "Cap the emails kept per business; each email is its own lead " +
            "row. The vendor defaults to 5.",
    ).optional(),
    min_reviews: z.number().int().min(0).describe(
        "Skip businesses with fewer Google reviews than this.",
    ).optional(),
    max_reviews: z.number().int().min(0).describe(
        "Skip businesses with more Google reviews than this.",
    ).optional(),
    include_variants: z.boolean().describe(
        "Also search up to four closely related categories, which usually " +
            "finds materially more businesses. Applies to single-category " +
            "queries only. The vendor defaults to true.",
    ).optional(),
    dry_run: z.boolean().describe(
        "Validate the request against every vendor check and return the " +
            "resolved plan without starting a scrape. Free.",
    ).optional(),
});
