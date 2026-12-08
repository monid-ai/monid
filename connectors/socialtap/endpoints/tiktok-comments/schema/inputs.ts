import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/tiktok/comments` query parameters. */
export const zTiktokCommentsQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A TikTok video or photo post link (tiktok.com/@user/video/<id>, " +
            "/@user/photo/<id>, m.tiktok.com/v/<id>.html, an embed or player " +
            "link, vm.tiktok.com/<code>, vt.tiktok.com/<code>, " +
            "tiktok.com/t/<code>) or a numeric video ID.",
    ),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(50),
    ...zCommonShape,
}).strict();
