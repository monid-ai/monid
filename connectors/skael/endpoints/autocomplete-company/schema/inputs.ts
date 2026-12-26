import { z } from "zod";

/** POST /api/enrichments/autocomplete_company body — the vendor mirror
 *  (https://api.skael.de/openapi.json, read 2026-12-26). */
export const zAutocompleteCompanyBody = z.object({
    query: z.string().min(3).max(255).describe(
        "Company-name prefix or substring; at least three searchable " +
            "characters.",
    ),
}).strict();
