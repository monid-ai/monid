import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().min(3).max(180).describe(
        "Public company website domain to audit (e.g. cloudflare.com). Provide domain and/or company_name.",
    ).optional(),
    "company_name": z.string().min(2).max(160).describe(
        "Legal or trade name of the supplier/counterparty to verify across LinkedIn, sanctions & trade logs.",
    ).optional(),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        "Optional 2-letter ISO country code (e.g. CN, US, DE) for context and trade lookup.",
    ).optional(),
    "include_trade_signals": z.boolean().optional().describe(
        "Set true to probe zero-cost Tendata customs importer/exporter count when company_name is given.",
    ),
    "declared_payee_name": z.string().min(2).max(160).describe(
        "Optional bank beneficiary / payee name on the invoice to cross-check against the contracting company.",
    ).optional(),
    "declared_manufacturer_name": z.string().min(2).max(160).describe(
        "Optional claimed producing factory name when different from the contracting exporter.",
    ).optional(),
}).describe(
    "Run live multi-source supplier/counterparty due diligence fusing LinkedIn, Similarweb, customs trade probes, DNS/RDAP, and DHS/OFAC sanctions.",
);
