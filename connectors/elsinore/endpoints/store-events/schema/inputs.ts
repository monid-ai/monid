import { z } from "zod";
import { zBefore, zLimit, zSellerId } from "../../../schema/common.ts";

/** GET /v1/stores/{seller_id}/events path params. */
export const zStoreEventsPathParams = z.object({
    seller_id: zSellerId,
}).strict();

/** GET /v1/stores/{seller_id}/events query params. */
export const zStoreEventsQueryParams = z.object({
    limit: zLimit.optional(),
    before: zBefore.optional(),
}).strict();
