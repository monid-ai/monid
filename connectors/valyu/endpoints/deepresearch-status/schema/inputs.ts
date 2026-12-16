import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-status
// OpenAPI v2.3.0 (verified 2026-12-08).
export const zValyuDeepResearchStatusPathParams = zTaskIdPathParams;

export const zValyuDeepResearchStatusQueryParams = z.strictObject({
    version: z.number().int().min(1)
        .describe(
            "Optional version number to retrieve (returns that version's output, sources, pdf_url, deliverables, and is_latest).",
        )
        .optional(),
});
