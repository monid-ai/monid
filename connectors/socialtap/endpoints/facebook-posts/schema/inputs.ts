import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/facebook/posts` query parameters. */
export const zFacebookPostsQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A Page's or person's vanity name (NASA, any case), numeric " +
            "profile ID or link (facebook.com/<name> with any tab, " +
            "profile.php?id=<id>, /people/<name>/<id>, /p/<name>-<id>).",
    ),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. Facebook applies since and " +
            "until to the timeline itself.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC). The first page starts there.",
    ).optional(),
    ...listShape(3),
    ...zCommonShape,
}).strict();
