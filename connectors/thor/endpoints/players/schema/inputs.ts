import { z } from "zod";

/** `GET /v1/nba/players` query parameters. */
export const zThorPlayersQueryParams = z.object({
    q: z.string().min(1).optional().describe(
        "Part of the player's name. Example: Gafford.",
    ),
    team_id: z.string().min(1).optional().describe(
        "A Thor team id (tm_...) to list one roster.",
    ),
    limit: z.number().int().min(1).max(200).optional().describe(
        "How many players to return.",
    ),
    cursor: z.string().min(1).optional().describe(
        "The next_cursor of the previous page.",
    ),
});
