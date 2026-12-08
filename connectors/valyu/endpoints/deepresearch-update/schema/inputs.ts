import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-update
// OpenAPI v2.3.0 (verified 2026-12-08).
export const zValyuDeepResearchUpdatePathParams = zTaskIdPathParams;

export const zValyuDeepResearchUpdateBody = z.strictObject({
    instruction: z.string().min(1)
        .describe("Follow-up instruction for the running research agent."),
});
