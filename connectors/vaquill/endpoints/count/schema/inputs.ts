import { z } from "zod";
import { scopeFields } from "../../../schema/common.ts";

/** Mirror of `StatuteCountRequest` (OpenAPI read 2026-12-13). Every field is
 *  optional: an empty body counts the whole corpus. */
export const zStatuteCountBody = z.object({
    ...scopeFields,
    query: z.string().min(2).max(500).optional().describe(
        "Boolean expression to count, sent with matchType 'boolean' (same " +
            "syntax as search). Omit to count the whole scope; a " +
            "natural-language question cannot be counted.",
    ),
    matchType: z.literal("boolean").optional().describe(
        "Required with query, and only with query.",
    ),
}).strict();
