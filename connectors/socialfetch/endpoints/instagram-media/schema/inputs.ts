import { z } from "zod";
import { zLabels } from "../../../schema/common.ts";

export { zInstagramProfilePathParams } from "../../../schema/common.ts";

/** `GET /v2/instagram/profiles/{profile}/media` query parameters. */
export const zInstagramMediaQueryParams = z.object({
    tab: z.enum(["posts", "reels", "tagged", "reposts"]).describe(
        "posts (vendor default), reels, tagged or reposts.",
    ).optional(),
    cursor: z.string().min(1).max(16384).describe(
        "nextCursor from the previous page (data.page.nextCursor). Send it " +
            "with the same tab.",
    ).optional(),
    labels: zLabels.optional(),
}).strict();
