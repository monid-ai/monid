import { z } from "zod";
import { zHarborPublicPagination } from "../../../../schema/common.ts";

/** `GET /public/sellers` query — faithful mirror of Harbor public OpenAPI. */
export const zHarborListSellersQuery = z.object({
    q: z.string().describe(
        "Free-text search over seller name, bio, and skills.",
    ).optional(),
    ...zHarborPublicPagination,
}).strict();
