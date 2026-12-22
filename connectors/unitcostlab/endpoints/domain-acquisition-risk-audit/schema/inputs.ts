import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().min(3).max(180).describe(
        'Target domain being evaluated for acquisition, expired-domain auction or brand transfer (e.g. "cloudflare.com").',
    ),
    "asking_price_usd": z.number().gt(0).max(10000000).describe(
        "Optional seller asking price or auction bid in USD to benchmark price per referring domain and authority.",
    ).optional(),
    "include_anchors": z.boolean().optional().describe(
        "Set true to inspect top-5 Ahrefs backlink anchor texts (hard-capped at limit=5) for PBN/casino/pharma spam.",
    ),
});
