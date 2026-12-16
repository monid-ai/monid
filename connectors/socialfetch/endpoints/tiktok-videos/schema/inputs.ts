import { z } from "zod";
import { zLabels } from "../../../schema/common.ts";

/** `GET /v1/tiktok/profiles/{handle}/videos` path parameters. */
export const zTiktokVideosPathParams = z.object({
    handle: z.string().min(1).max(128).describe(
        "TikTok handle whose videos should be listed.",
    ),
}).strict();

/**
 * Query parameters. The vendor's `hostMedia` option (a surcharge per hosted
 * file) is not mirrored: this endpoint is one flat credit per
 * page, and the strict object rejects the key.
 */
export const zTiktokVideosQueryParams = z.object({
    sortBy: z.enum(["latest", "popular"]).describe(
        "Optional sort order for the returned TikTok videos.",
    ).optional(),
    cursor: z.string().min(1).describe(
        "Pagination cursor returned by a previous response " +
            "(data.page.nextCursor).",
    ).optional(),
    userId: z.string().min(1).describe(
        "Optional TikTok user id to speed up the request.",
    ).optional(),
    region: z.string().describe(
        "Optional ISO 3166-1 country code for the request.",
    ).optional(),
    trim: z.boolean().describe(
        "Optional flag for a smaller response with fewer fields.",
    ).optional(),
    includePinned: z.boolean().describe(
        "Whether to include videos pinned to the top of the profile. " +
            "Default: true. Set false to leave pinned videos out; pages can " +
            "then come back shorter or empty, so keep following hasMore and " +
            "cursor. Send the same value on every page.",
    ).optional(),
    labels: zLabels.optional(),
}).strict();
