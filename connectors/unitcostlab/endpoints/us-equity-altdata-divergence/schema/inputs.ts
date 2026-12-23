import { z } from "zod";

export const zBody = z.strictObject({
    "ticker": z.string().regex(new RegExp("^[A-Z]{1,5}(?:\\.[A-Z])?$", "u"))
        .describe(
            'US listed stock ticker symbol (e.g. "DUOL", "SHOP", "NVDA").',
        ),
    "company_domain": z.string().min(3).max(160).describe(
        'Optional public company domain (e.g. "duolingo.com") for live Similarweb traffic momentum.',
    ).optional(),
    "company_name": z.string().min(2).max(100).describe(
        'Optional company or brand name (e.g. "Duolingo") for LinkedIn hiring, Reddit and X sentiment sampling.',
    ).optional(),
    "exchange": z.enum(["NASDAQ", "NYSE", "AMEX"]).describe(
        "Optional primary exchange (NASDAQ/NYSE/AMEX) for MarketBeat analyst ratings lookup.",
    ).optional(),
    "cik": z.string().regex(new RegExp("^(?!0+$)\\d{1,10}$", "u")).describe(
        "Optional SEC CIK (1-10 digits) to bypass ticker-to-CIK resolution for SEC Form 4 insider lookup.",
    ).optional(),
    "as_of_date": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Optional YYYY-MM-DD point-in-time cutoff; excludes Form 4 filings published after this date.",
        ).optional(),
    "previous_report_id": z.string().min(6).max(64).describe(
        "Optional prior R14 report_id to compute delta changes in Wall Street vs alt-data divergence.",
    ).optional(),
    "compare_previous": z.boolean().describe(
        "When true, automatically compares against the latest cached R14 snapshot for this ticker.",
    ).optional(),
});
