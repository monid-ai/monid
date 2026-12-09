import { z } from "zod";
import { zLimit, zSellerId } from "../../../schema/common.ts";

/** GET /v1/stores/{seller_id}/products path params. */
export const zStoreProductsPathParams = z.object({
    seller_id: zSellerId,
}).strict();

/** GET /v1/stores/{seller_id}/products query params. */
export const zStoreProductsQueryParams = z.object({
    sort: z.enum(["new", "rising", "sold"]).describe(
        "Order: new (newest first seen), rising (highest recent daily " +
            "units-sold rate) or sold (highest public sold count). Vendor " +
            "default: new.",
    ).optional(),
    limit: zLimit.optional(),
}).strict();
