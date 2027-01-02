import { z } from "zod";
import { zLabels, zTwitterBy } from "../../../schema/common.ts";

export { zTwitterHandlePathParams } from "../../../schema/common.ts";

/** `GET /v1/twitter/profiles/{handle}/tweets` query parameters. */
export const zTwitterTweetsQueryParams = z.object({
    limit: z.number().int().min(1).max(100).describe(
        "Requested page size, 1 to 100. Best effort; the actual page size " +
            "may differ.",
    ).optional(),
    cursor: z.string().min(1).describe(
        "Opaque pagination cursor returned by a previous response " +
            "(data.page.nextCursor).",
    ).optional(),
    includeReplies: z.boolean().describe(
        "When true, includes reply tweets. Defaults to false.",
    ).optional(),
    includePinned: z.boolean().describe(
        "When true, includes the pinned tweet when available.",
    ).optional(),
    by: zTwitterBy.optional(),
    labels: zLabels.optional(),
}).strict();
