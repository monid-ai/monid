import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-public
// OpenAPI v2.3.0 (verified 2026-12-08).
export const zValyuDeepResearchPublicPathParams = zTaskIdPathParams;

export const zValyuDeepResearchPublicBody = z.strictObject({
    public: z.boolean()
        .describe(
            "Set true to enable an unauthenticated public share link, or false to make the task private.",
        ),
});
