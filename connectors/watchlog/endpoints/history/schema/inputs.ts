import { z } from "zod";

/**
 * /history query params — mirrors the vendor OpenAPI
 * (https://www.watchlog.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zWatchlogHistoryQueryParams = z.strictObject({
    watch_id: z.string().regex(
        /^(?:id[0-9]{5,12}|(?![Ii][Dd][0-9]+:)[A-Za-z0-9][A-Za-z0-9./-]{1,28}[A-Za-z0-9](?::(?:new|used))?(?::(?:europe|north-america|asia-pacific|middle-east|us|de|it|uk|fr|ch|es|nl|be|at|pl|jp|hk|sg|ae|ca|au))?)$/,
    ).describe(
        "Watch reference number (126610LN), optionally narrowed to a condition and sellers' region (126610LN:used:europe), or a listing id (id49860660).",
    ),
    marketplace: z.enum(["com", "eu", "co.uk"])
        .describe(
            "Currency of the prices: `com` (USD), `eu` (EUR) or `co.uk` (GBP).",
        ).optional(),
    days: z.number().int().min(1).max(730).describe(
        "History period in days. Default 90; the free plan reads the last 30.",
    ).optional(),
});
