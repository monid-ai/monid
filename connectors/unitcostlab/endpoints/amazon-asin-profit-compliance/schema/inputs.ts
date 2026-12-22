import { z } from "zod";

export const zBody = z.strictObject({
    "asin": z.string().min(10).max(500).describe(
        "10-character Amazon ASIN or official Amazon product URL (e.g. B0F3PQHWTZ or https://www.amazon.com/dp/B0F3PQHWTZ).",
    ),
    "amazon_domain": z.enum([
        "amazon.com",
        "amazon.ca",
        "amazon.co.uk",
        "amazon.de",
        "amazon.co.jp",
    ]).optional().describe(
        "Target Amazon marketplace domain (default: amazon.com).",
    ),
    "origin_country": z.enum(["CN", "HK"]).optional().describe(
        "Manufacturing/export origin country for 2026 US tariff stacking (CN or HK).",
    ),
    "unit_fob_usd": z.number().gt(0).max(100000).describe(
        "Confirmed factory FOB cost per unit in USD. Omit for a conditional ceiling. A 1688 listing alone cannot qualify a test order.",
    ).optional(),
    "alibaba_1688_url": z.string().url().describe(
        "Optional 1688.com product URL to fetch live Chinese factory tier pricing.",
    ).optional(),
    "hts_code": z.string().regex(new RegExp("^\\d{4}(?:\\.?\\d{2}){1,3}$", "u"))
        .describe(
            "Optional 6/8/10-digit USITC HTSUS tariff code. If omitted, inferred from live Amazon product title.",
        ).optional(),
    "quantity": z.number().int().min(1).max(500000).optional().describe(
        "Planned purchase order quantity for landed duty and CBP MPF/HMF modeling (default: 500).",
    ),
    "target_margin_pct": z.number().min(1).max(85).optional().describe(
        "Target net contribution margin percentage used to reverse-solve max allowable FOB (default: 25).",
    ),
    "referral_fee_pct": z.number().min(1).max(45).optional().describe(
        "Amazon marketplace referral fee percentage (default: 15).",
    ),
    "include_reviews": z.boolean().optional().describe(
        "Set true to also fetch live Amazon customer reviews and cluster return/defect pain points.",
    ),
    "pack_units": z.number().int().min(1).max(100).optional().describe(
        "Optional number of identical units per retail pack (default 1) to normalize per-unit retail price and max FOB.",
    ),
    "previous_report_id": z.string().min(6).max(64).describe(
        "Optional prior R01 report_id to compute delta changes in retail price, duty rate, and net margin.",
    ).optional(),
    "compare_previous": z.boolean().describe(
        "When true, automatically compares against the latest cached R01 snapshot for this ASIN.",
    ).optional(),
}).describe(
    "Evaluate a live Amazon ASIN for real-time competition, 2026 FBA cliffs, US tariffs, compliance flags, and max allowable FOB.",
);
