import { z } from "zod";
import { zCaseId } from "../../../schema/case-law.ts";

/** Mirror of the case batch request (OpenAPI read 2026-12-13). The 50 cap
 *  applies after duplicates collapse, so it is the vendor's 422 rather than
 *  a schema bound (a cross-field refine does not survive compilation). */
export const zInput = z.object({
    caseIds: z.array(zCaseId).min(1).max(200).describe(
        "Case ids from a search, resolve or list result. Up to 50 distinct " +
            "ids (upstream answers 422 past that; 200 is the raw list " +
            "ceiling); a repeated id is answered and charged once.",
    ),
}).strict();
