import { defineEndpoint } from "@shared/core";
import { zActivityCodesBody } from "./schema/inputs.ts";

/**
 * `POST /activity-codes` — free-text words to the official CNAE codes the
 * company endpoints filter by. FREE (inherits the provider model).
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Brazilian Activity Codes (CNAE)",
        summary: "Turn words like 'restaurante' into the CNAE codes Prospek " +
            "filters companies by.",
        description: "Search Brazil's official activity code table (CNAE) " +
            "by words and get up to three matching codes in total with " +
            "their descriptions, e.g. 'restaurante' returns 5611201 " +
            "(Restaurantes e similares). A word matches the official " +
            "Portuguese description as written, accents included: " +
            "'odontológica' finds 8630504, 'odontologica' and " +
            "'dentista' find nothing. " +
            "Pass a returned `code` as `activityCode` to " +
            "prospek#companies/count and prospek#companies/search. Free.",
        categories: ["company-enrichment"],
    },
    request: { method: "POST", path: "/activity-codes" },
    input: { schema: { body: zActivityCodesBody } },
});
