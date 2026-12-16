import { z } from "zod";

/** GET /v1/videos/digest query, mirrored from the vendor OpenAPI: `limit`
 *  is the only parameter (anything else is a vendor 400). */
export const zVideosDigestQuery = z.object({
    limit: z.number().int().min(1).max(100).optional().describe(
        "How many videos to return, 1-100 (vendor default 50).",
    ),
}).strict();
