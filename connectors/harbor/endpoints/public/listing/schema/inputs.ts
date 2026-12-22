import { z } from "zod";

/** `GET /public/listings/{idOrSlug}` path — listing UUID or slug. */
export const zHarborListingPathParams = z.object({
    idOrSlug: z.string().min(1).describe(
        "Listing UUID or public slug (today identical to the id).",
    ),
}).strict();
