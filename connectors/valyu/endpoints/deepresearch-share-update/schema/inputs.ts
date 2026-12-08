import { z } from "zod";
import { zTaskIdPathParams } from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/deepresearch-share-update
// OpenAPI v2.3.0 (verified 2026-12-08). Defaults are left to Valyu.
export const zValyuDeepResearchShareUpdatePathParams = zTaskIdPathParams;

export const zValyuDeepResearchShareUpdateBody = z.strictObject({
    add: z.array(z.string().min(1)).min(1)
        .describe(
            "Email addresses (name@company.com) or company domains (@company.com) to grant access.",
        )
        .optional(),
    remove: z.array(z.string().min(1)).min(1)
        .describe(
            "Email addresses or company domains to revoke access from.",
        )
        .optional(),
    notify: z.boolean()
        .describe(
            "Email each person in add a link to the report (default true; domains are never emailed).",
        )
        .optional(),
    shared_by: z.string().min(1).max(80)
        .describe(
            "Sender name shown in notification emails (max 80 chars; defaults to organization name).",
        )
        .optional(),
});
