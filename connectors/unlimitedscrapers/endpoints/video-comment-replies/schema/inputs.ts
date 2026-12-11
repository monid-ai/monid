import { z } from "zod";
import {
    zCount,
    zCursor,
    zRaw,
    zVideoId,
    zVideoUrl,
} from "../../../schema/common.ts";

/** GET /tiktok/video/comment/replies query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zVideoCommentRepliesQueryParams = z.object({
    video_id: zVideoId.optional(),
    url: zVideoUrl.optional(),
    comment_id: z.string().regex(/^\d+$/).describe(
        "Numeric id of the parent comment, from " +
            "unlimitedscrapers#tiktok/video/comments.",
    ),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
}).strict();
