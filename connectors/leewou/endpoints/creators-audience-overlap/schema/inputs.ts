import { z } from "zod";
import { zCreatorRef, zPlatform } from "../../../schema/common.ts";

/** Leewou `POST /v1/creators/audience-overlap` body (OpenAPI
 *  `AudienceOverlapRequest`, https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zAudienceOverlapBody = z.strictObject({
    platform: zPlatform,
    usernames: z.array(zCreatorRef).min(2).max(10).describe(
        "2 to 10 creators on the same platform.",
    ),
});
