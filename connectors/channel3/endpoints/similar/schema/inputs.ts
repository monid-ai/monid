import { z } from "zod";
import {
    zBaseConfig,
    zPageTokenValue,
    zProductPageLimit,
    zSearchFilters,
} from "../../../schema/common.ts";

/** `POST /v1/similar` body: the vendor's SimilarProductsRequest. */
export const zSimilarBody = z.object({
    product_id: z.string().min(1).describe(
        "Channel3 product id to find similar products for (`products[].id` " +
            "or `product.id` from another channel3 call).",
    ),
    limit: zProductPageLimit,
    filters: zSearchFilters.describe(
        "Return only similar products that match every filter.",
    ).optional(),
    config: zBaseConfig.describe("Locale and units.").optional(),
    page_token: zPageTokenValue.nullable().describe(
        "`next_page_token` from a previous similar page, to fetch the next " +
            "page.",
    ).optional(),
}).strict();
