import { z } from "zod";
import { zEnrichMode } from "../../../schema/common.ts";

/**
 * POST /v2/people/enrich/by-email body — the vendor mirror (openapi.json
 * `enrich_person_by_email`, 2026-12-15). `mode` is optional here (Village
 * defaults it to cached_first); the binding narrows and requires it.
 */
export const zByEmailBody = z.object({
    email: z.email().describe(
        "Work or personal email address of the person to look up.",
    ),
    mode: zEnrichMode.optional(),
}).strict();
