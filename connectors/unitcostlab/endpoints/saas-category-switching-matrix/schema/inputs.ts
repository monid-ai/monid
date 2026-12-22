import { z } from "zod";

export const zBody = z.strictObject({
    "product_name": z.string().min(2).max(80).describe(
        'Incumbent SaaS product name to audit switching alternatives and churn drivers (e.g. "HubSpot CRM" or "Monday.com").',
    ),
    "g2_slug": z.string().min(2).max(100).describe(
        'Optional exact G2 product slug (e.g. "hubspot-sales-hub") to skip catalog lookup.',
    ).optional(),
    "capterra_product_id": z.string().regex(new RegExp("^\\d{1,12}$", "u"))
        .describe(
            "Optional numeric Capterra product ID to pull verified buyer reviews directly.",
        ).optional(),
    "capterra_slug": z.string().min(2).max(100).describe(
        'Optional Capterra URL slug matching capterra_product_id (e.g. "HubSpot-CRM").',
    ).optional(),
    "data_portability_blocked": z.boolean().describe(
        "Optional flag indicating critical incumbent data cannot be exported/migrated; withdraws switching recommendation when true.",
    ).optional(),
});
