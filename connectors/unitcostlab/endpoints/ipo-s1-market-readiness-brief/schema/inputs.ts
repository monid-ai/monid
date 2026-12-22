import { z } from "zod";

export const zBody = z.strictObject({
    "company_name": z.string().min(2).max(100).describe(
        'Pre-IPO or newly filing company name (e.g. "CoreWeave", "Klarna", "Chime").',
    ),
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Issuer primary domain for live web demand and customer corroboration (e.g. "klarna.com").',
        ),
    "ticker": z.string().regex(new RegExp("^[A-Z]{1,5}$", "u")).describe(
        "Optional proposed IPO ticker symbol to match inside the StockAnalysis IPO calendar.",
    ).optional(),
    "sec_cik": z.string().regex(new RegExp("^\\d{1,10}$", "u")).describe(
        "Optional SEC CIK number to verify live EDGAR S-1 / S-1/A registration filings.",
    ).optional(),
    "g2_url": z.string().url().describe(
        "Optional G2 product URL to verify enterprise customer satisfaction against S-1 growth claims.",
    ).optional(),
    "app_store_id": z.string().regex(new RegExp("^\\d{5,15}$", "u")).describe(
        "Optional Apple App Store numeric app ID to sample recent consumer complaints.",
    ).optional(),
    "glassdoor_url": z.string().url().describe(
        "Optional Glassdoor company Overview/Reviews URL for employer profile corroboration.",
    ).optional(),
});
