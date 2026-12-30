import { z } from "zod";
import { zThorDate } from "../../../schema/common.ts";

/** `GET /v1/nba/minutes` query parameters. */
export const zThorMinutesQueryParams = z.object({
    date: zThorDate.optional().describe(
        "The slate date, YYYY-MM-DD; tonight when omitted.",
    ),
    team_id: z.string().min(1).optional().describe(
        "A Thor team id (tm_...) for one team only.",
    ),
    player_id: z.string().min(1).optional().describe(
        "A Thor player id (pl_...) from thor#nba/players for one player only.",
    ),
});
