import { z } from "zod";
import { zCreatorRef } from "../../../schema/common.ts";

/** Leewou `POST /v1/creators/reach-estimate` body (OpenAPI
 *  `ReachEstimateRequest`, https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zReachEstimateBody = z.strictObject({
    platform: z.literal("instagram").describe(
        "instagram (the only platform with estimates).",
    ),
    username: zCreatorRef.describe(
        "Handle (with or without @) or profile link.",
    ),
    content_type: z.enum(["reel", "post", "story"]).describe(
        "The kind of content to estimate. Default: reel.",
    ).optional(),
    format: z.enum(["image", "video"]).describe(
        "Stories only: image or video (default video). Posts are image posts; for a video use content_type reel. Reels take no format.",
    ).optional(),
});
