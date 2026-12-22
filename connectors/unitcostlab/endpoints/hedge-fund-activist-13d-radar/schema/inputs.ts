import { z } from "zod";

export const zBody = z.strictObject({
    "ticker": z.string().regex(new RegExp("^[A-Z]{1,5}(?:\\.[A-Z])?$", "u"))
        .describe(
            'US public equity ticker symbol (e.g. "NVDA", "MSFT", "DIS").',
        ),
    "issuer_cik": z.string().regex(new RegExp("^\\d{1,10}$", "u")).describe(
        'Optional issuer SEC CIK number (e.g. "1045810" for NVDA) to bypass live ticker-to-CIK lookup for Form 4 insider filings.',
    ).optional(),
    "hedge_fund_cik": z.string().regex(new RegExp("^\\d{1,10}$", "u")).describe(
        'Optional institutional/activist hedge fund SEC CIK (e.g. "1067983") to check 13F position alignment.',
    ).optional(),
    "chamber": z.enum(["house", "senate"]).describe(
        'Optional US Congressional chamber filter for STOCK Act filings ("house" or "senate").',
    ).optional(),
    "date_range": z.string().regex(
        new RegExp("^\\d{4}-\\d{2}-\\d{2}\\.\\.\\d{4}-\\d{2}-\\d{2}$", "u"),
    ).describe(
        "Optional transaction window in YYYY-MM-DD..YYYY-MM-DD format for Congressional disclosures.",
    ).optional(),
    "as_of_date": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Optional YYYY-MM-DD point-in-time cutoff; excludes 13D, Congress and Form 4 disclosures published after this date.",
        ).optional(),
});
