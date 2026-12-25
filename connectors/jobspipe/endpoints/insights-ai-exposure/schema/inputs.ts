import { z } from "zod";
import { zWindowDays } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/insights/technology/ai-exposure` query (the vendor's
 *  OpenAPI of 2026-12-20). */
export const zJobsPipeAiExposureQuery = z.strictObject({
    window_days: zWindowDays,
    by: z.enum(["occupation", "industry"]).describe(
        "Group rows by ISCO occupation or ISIC division.",
    ),
});
