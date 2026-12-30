import { z } from "zod";
import { zDirection, zWindowDays } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/insights/occupations/{code}/skills/trending` query (the
 *  vendor's OpenAPI of 2026-12-20); the code is `zOccupationPath`. */
export const zJobsPipeTrendingQuery = z.strictObject({
    window_days: zWindowDays,
    direction: zDirection,
});
