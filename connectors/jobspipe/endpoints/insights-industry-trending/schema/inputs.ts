import { z } from "zod";
import { zDirection, zWindowDays } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/insights/industries/{division}/skills/trending` path
 *  and query (the vendor's OpenAPI of 2026-12-20). */
export const zJobsPipeIndustryPath = z.strictObject({
    division: z.string().regex(/^\d{2}$/).describe(
        "ISIC Rev.4 division, 2 digits, e.g. 62.",
    ),
});

export const zJobsPipeIndustryTrendingQuery = z.strictObject({
    window_days: zWindowDays,
    direction: zDirection,
});
