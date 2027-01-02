import { z } from "zod";
import { zCursor } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `google_maps/search` site tool. */
export const zGoogleMapsSearchBody = z.object({
    query: z.string().min(1).describe(
        "What to look for, like coffee or dentists in Austin, TX.",
    ),
    location: z.string().min(1).describe(
        "A place name or lat,lng. Without it, name the city in query.",
    ).optional(),
    cursor: zCursor.optional(),
}).strict();
