import { z } from "zod";

export const zBody = z.strictObject({
    "company_slug": z.string().min(2).max(80).describe(
        'Levels.fyi company slug in lowercase (e.g. "databricks", "google", "airbnb").',
    ),
    "company_name": z.string().min(2).max(100).describe(
        'Employer display name for Indeed reviews, H-1B matching, and LinkedIn hiring checks (e.g. "Databricks").',
    ),
    "job_family_slug": z.string().min(2).max(80).optional().describe(
        'Levels.fyi job family slug (e.g. "software-engineer", "product-manager", "data-scientist").',
    ),
    "location_slug": z.string().min(2).max(80).describe(
        'Optional Levels.fyi location slug (e.g. "san-francisco-bay-area", "greater-seattle-area").',
    ).optional(),
    "offer_total_comp_usd": z.number().min(20000).max(5000000).describe(
        "Optional quoted annual total compensation in USD to benchmark against Levels.fyi median/percentiles.",
    ).optional(),
    "offer_base_usd": z.number().min(20000).max(2000000).describe(
        "Optional quoted annual base salary in USD to compare against same-role Levels.fyi base pay and matched H-1B wages.",
    ).optional(),
    "glassdoor_url": z.string().url().describe(
        "Optional full Glassdoor company Overview/Reviews URL (containing numeric E/IE ID) for employer profile enrichment.",
    ).optional(),
    "h1b_year": z.number().int().min(2020).max(2025).optional().describe(
        "H-1B LCA filing year to query on Levels.fyi (2020–2025).",
    ),
});
