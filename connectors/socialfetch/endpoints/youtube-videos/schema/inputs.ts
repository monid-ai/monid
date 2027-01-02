import { z } from "zod";
import { zLabels } from "../../../schema/common.ts";

/** `GET /v1/youtube/channels/videos` query parameters. */
export const zYoutubeVideosQueryParams = z.object({
    channelId: z.string().min(1).max(4096).describe(
        "Optional YouTube channel id for the request.",
    ).optional(),
    handle: z.string().describe(
        "Optional YouTube channel handle for the request.",
    ).optional(),
    sortBy: z.enum(["latest", "popular"]).describe(
        "Optional sort order for the returned YouTube videos.",
    ).optional(),
    cursor: z.string().min(1).describe(
        "Opaque pagination cursor returned by a previous response " +
            "(data.page.nextCursor).",
    ).optional(),
    includeExtras: z.boolean().describe(
        "Optional flag to include richer per video metadata when available.",
    ).optional(),
    labels: zLabels.optional(),
}).strict();
