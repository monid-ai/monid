import { z } from "zod";

export const zBody = z.strictObject({
    "supplier_name": z.string().min(2).max(160).describe(
        'English or Chinese legal name of the China supplier/factory (e.g. "Shenzhen Anker Innovations Co., Ltd.").',
    ),
    "product_keyword_cn": z.string().min(1).max(100).describe(
        'Chinese product keyword to cross-check real 1688 factory wholesale listings (e.g. "氮化镓充电器").',
    ),
    "uscc": z.string().regex(new RegExp("^[0-9A-Z]{18}$", "u")).describe(
        "Optional 18-character China Unified Social Credit Code (USCC) for checksum & province industrial-belt validation.",
    ).optional(),
    "alibaba_1688_url": z.string().url().describe(
        "Optional specific 1688 offer URL to inspect exact tier pricing and MOQ.",
    ).optional(),
    "linkedin_slug": z.string().min(2).max(100).describe(
        "Optional LinkedIn company slug override if different from supplier_name.",
    ).optional(),
    "declared_payee_name": z.string().min(2).max(160).describe(
        "Optional bank beneficiary / payee name on the proforma invoice to detect offshore or unrelated-payee wire risk.",
    ).optional(),
    "declared_manufacturer_name": z.string().min(2).max(160).describe(
        "Optional claimed producing factory name when different from the exporting supplier.",
    ).optional(),
});
