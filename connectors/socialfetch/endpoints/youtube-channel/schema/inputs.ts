import { z } from "zod";

/** `GET /v1/youtube/channel` query parameters. */
export const zYoutubeChannelQueryParams = z.object({
    channelId: z.string().min(1).max(4096).describe(
        "Optional YouTube channel id for the request.",
    ).optional(),
    handle: z.string().min(1).max(64).describe(
        "Optional YouTube channel handle for the request.",
    ).optional(),
    url: z.string().min(1).max(4096).describe(
        "Optional YouTube channel URL for the request.",
    ).optional(),
}).strict();
