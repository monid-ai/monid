import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-versions-restore
// OpenAPI v2.3.0 (verified 2026-12-08). Path parameters are strings in RunInput.
export const zValyuDeepResearchVersionRestorePathParams = zTaskIdPathParams
    .extend({
        n: z.string().regex(/^[1-9]\d*$/)
            .describe("Positive integer version number to restore."),
    }).strict();
