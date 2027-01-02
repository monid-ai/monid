import { z } from "zod";
import { zFinderPersonUrl } from "../../../schema/finders.ts";

/** POST /v2/people/overlap body: the vendor mirror (openapi.json
 *  `check_overlap`, 2026-12-22). */
export const zOverlapBody = z.object({
    person_a_linkedin_url: zFinderPersonUrl,
    person_b_linkedin_url: zFinderPersonUrl,
    min_overlap_months: z.number().int().min(0).max(120).describe(
        "The shortest shared time that counts, in months (Village's " +
            "default 1).",
    ).optional(),
}).strict();
