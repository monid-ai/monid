import { z } from "zod";

/** GET /v1/tools/ats-detector — vendor query-parameter mirror
 *  (https://jobpostingsapi.com/docs/detectcompanyats). */
export const zDetectAtsQueryParams = z.object({
    company: z.string().min(1).describe(
        "Company domain, name, or career-board slug to inspect (e.g. 'stripe.com', 'vanta', 'anthropic.com').",
    ).optional(),
}).strict();
