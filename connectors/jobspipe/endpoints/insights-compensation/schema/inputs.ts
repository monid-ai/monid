import { z } from "zod";
import { zWindowDays } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/insights/occupations/{code}/compensation` query (the
 *  vendor's OpenAPI of 2026-12-20); the code is `zOccupationPath`. */
export const zJobsPipeCompensationQuery = z.strictObject({
    window_days: zWindowDays,
    country: z.string().regex(/^[A-Z]{2}$/).optional().describe(
        "ISO 3166-1 alpha-2 country, two uppercase letters, e.g. US.",
    ),
});
