import { z } from "zod";
import { zCursor } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `google_maps/reviews` site tool. */
export const zGoogleMapsReviewsBody = z.object({
    place: z.string().min(1).describe(
        "Google Maps link, place_id or cid.",
    ),
    sort: z.enum(["relevance", "newest", "highest", "lowest"]).describe(
        "Order (vendor default relevance).",
    ).optional(),
    cursor: zCursor.optional(),
}).strict();
