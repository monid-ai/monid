import { z } from "zod";
import { zLimit, zOffset } from "../../../schema/case-law.ts";

/** Mirror of the case statutes query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    resolvedOnly: z.boolean().optional().describe(
        "Keep only citations matched to exactly one statute section.",
    ),
    limit: zLimit,
    offset: zOffset,
}).strict();
