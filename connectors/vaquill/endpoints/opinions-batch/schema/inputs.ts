import { z } from "zod";
import { zOpinionFormat, zOpinionId } from "../../../schema/case-law.ts";

/** Mirror of the opinion batch request (OpenAPI read 2026-12-13). The 20
 *  cap applies after duplicates collapse, so it is the vendor's 422 rather
 *  than a schema bound. */
export const zInput = z.object({
    opinionIds: z.array(zOpinionId).min(1).max(100).describe(
        "Opinion ids from a case's opinions list. Up to 20 distinct ids " +
            "(upstream answers 422 past that; 100 is the raw list " +
            "ceiling); a repeated id is answered and charged once.",
    ),
    format: zOpinionFormat,
}).strict();
