import { z } from "zod";

/** POST /api/enrichments/get_company body — the vendor mirror
 *  (https://api.skael.de/openapi.json, read 2026-12-26). Either
 *  `company_id` or the register tuple; the cross-field rule is in the
 *  endpoint's notes. */
export const zGetCompanyBody = z.object({
    company_id: z.string().max(128).describe(
        "Canonical German company id " +
            "`DE-{REGISTER_TYPE}-{COURT_CODE}-{REGISTER_NUMBER}`, e.g. " +
            "'DE-HRB-D2601-237558', as returned by search and typeahead.",
    ).optional(),
    register_type: z.string().max(16).describe(
        "Register type (HRB, HRA, PR, GnR, VR), with court_code and " +
            "register_number when company_id is not given.",
    ).optional(),
    court_code: z.string().max(16).describe(
        "Register court code, e.g. D2601 (München) or F1103 (Berlin " +
            "Charlottenburg).",
    ).optional(),
    register_number: z.string().max(64).describe(
        "Register number at that court, e.g. '237558'.",
    ).optional(),
}).strict();
