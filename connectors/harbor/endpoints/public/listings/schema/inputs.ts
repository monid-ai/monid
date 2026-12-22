import { z } from "zod";
import {
    zHarborListingType,
    zHarborPublicPagination,
} from "../../../../schema/common.ts";

/** `GET /public/listings` query — faithful mirror of Harbor public OpenAPI. */
export const zHarborListListingsQuery = z.object({
    q: z.string().min(1).describe(
        "Free-text search over title and summary.",
    ).optional(),
    category: z.string().min(1).describe(
        "Category slug (see `harbor#public/categories`).",
    ).optional(),
    type: zHarborListingType.optional(),
    minPrice: z.number().int().min(0).describe(
        "Minimum price in minor units (cents).",
    ).optional(),
    maxPrice: z.number().int().min(0).describe(
        "Maximum price in minor units (cents).",
    ).optional(),
    ...zHarborPublicPagination,
}).strict();
