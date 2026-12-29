import { z } from "zod";
import { zCreatorRef, zPlatform } from "../../../schema/common.ts";

/** Leewou `POST /v1/creators/purchase-intent` body (OpenAPI
 *  `PurchaseIntentRequest`, https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zPurchaseIntentBody = z.strictObject({
    platform: zPlatform,
    username: zCreatorRef.describe(
        "Handle (with or without @) or profile link.",
    ),
});
