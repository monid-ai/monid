import { z } from "zod";

export const zBody = z.strictObject({
    "ticker": z.string().regex(
        new RegExp("^[A-Z][A-Z0-9]{0,5}(?:[.-][A-Z0-9]{1,3})?$", "u"),
    ).describe(
        "US ticker, e.g. AAPL or BRK-B. Give exactly one of ticker or cik.",
    ).optional(),
    "cik": z.string().regex(new RegExp("^(?!0+$)\\d{1,10}$", "u")).describe(
        "Issuer SEC CIK, 1–10 decimal digits, with or without leading zeros. Omit when using ticker.",
    ).optional(),
    "as_of_date": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Optional YYYY-MM-DD point-in-time cutoff; excludes SEC filings, Form 4 trades and posts published after this date.",
        ).optional(),
});
