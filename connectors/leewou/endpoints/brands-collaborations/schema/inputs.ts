import { z } from "zod";
import { zCreatorRef, zPlatform } from "../../../schema/common.ts";

/** Leewou `POST /v1/brands/collaborations` body (OpenAPI
 *  `BrandCollaborationsRequest`, https://api.leewou.com/v1/openapi.json, 2026-12-09). Exactly one of `brand` or
 *  `creator`: bound as a union in endpoint.ts. */
export const zBrandCollaborationsBody = z.strictObject({
    platform: zPlatform,
    brand: z.string().min(1).max(100).describe(
        "A brand: its handle (gymshark, @gymshark), hashtag or name. Returns recent posts about it and the creators behind them.",
    ).optional(),
    creator: zCreatorRef.describe(
        "Or a creator: returns the brands in their sponsored posts. Set brand or creator, not both.",
    ).optional(),
    match: z.enum(["mention", "hashtag", "keyword"]).describe(
        "How posts match the brand. mention (Instagram only, the default there): posts that tag @brand. hashtag (default on TikTok and YouTube): #brand. keyword: the words in the caption.",
    ).optional(),
    limit: z.number().int().min(10).max(100).describe(
        "Posts to read, 10 to 100 (brand searches). Default: 50.",
    ).optional(),
});
