import { z } from "zod";

/** GET /events/{event_id} path params. */
export const zAegisEventPathParams = z.object({
    event_id: z.string().min(1).max(100).describe(
        "Event id, as returned by /events/search.",
    ),
}).strict();
