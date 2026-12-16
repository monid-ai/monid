import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-edit-get
// OpenAPI v2.3.0 (verified 2026-12-08).
export const zValyuDeepResearchEditGetPathParams = zTaskIdPathParams.extend({
    edit_id: z.string().min(1)
        .describe("Edit ID returned by POST /v1/deepresearch/tasks/{id}/edit."),
}).strict();
