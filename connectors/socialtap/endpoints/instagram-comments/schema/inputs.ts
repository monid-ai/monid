import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/instagram/comments` query parameters. */
export const zInstagramCommentsQueryParams = z.object({
    url: z.string().max(2048).describe(
        "An Instagram post, reel or carousel link " +
            "(instagram.com/p/<code>/, /reel/<code>/, /reels/<code>/, " +
            "/tv/<code>/, /<username>/p/<code>/, /share/…, m.instagram.com, " +
            "instagr.am) or its shortcode. Also its numeric media ID, with " +
            "or without the _<user id> suffix.",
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
    ...listShape(24),
    ...zCommonShape,
}).strict();
