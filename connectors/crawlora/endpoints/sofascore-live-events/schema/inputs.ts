import { z } from "zod";

/** GET /sofascore/live-events query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zSofascoreLiveEventsQueryParams = z.object({
    sport: z.enum([
        "american-football",
        "aussie-rules",
        "badminton",
        "bandy",
        "baseball",
        "basketball",
        "beach-volley",
        "cricket",
        "darts",
        "esports",
        "floorball",
        "football",
        "futsal",
        "handball",
        "ice-hockey",
        "mma",
        "minifootball",
        "padel",
        "rugby",
        "snooker",
        "table-tennis",
        "tennis",
        "volleyball",
        "waterpolo",
    ]).describe("Sport key."),
}).strict();
