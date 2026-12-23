import { z } from "zod";

export const zBody = z.strictObject({
    "brand_name": z.string().min(2).max(80).describe(
        'Official brand name to audit for MAP policy enforcement and unauthorized sellers (e.g. "Stanley").',
    ),
    "product_query": z.string().min(2).max(120).describe(
        'Specific SKU name or model string to scan for MAP violations (e.g. "Stanley Quencher 40oz").',
    ),
    "map_price_usd": z.number().min(1).max(10000).describe(
        "Authorized Minimum Advertised Price (MAP) in USD used to compute channel undercut severity.",
    ),
    "asin": z.string().min(10).max(500).describe(
        "Optional 10-character Amazon US ASIN or Amazon product URL to pull live BuyBox and third-party seller offer counts.",
    ).optional(),
    "cn_wholesale_query": z.string().min(1).max(100).describe(
        "Optional Chinese 1688 search keyword to check for unauthorized factory overruns or knockoffs.",
    ).optional(),
    "previous_report_id": z.string().min(6).max(64).describe(
        "Optional prior R33 report_id to compute delta changes in MAP violations and worst undercut.",
    ).optional(),
    "compare_previous": z.boolean().describe(
        "When true, automatically compares against the latest cached R33 snapshot for this brand/SKU.",
    ).optional(),
});
