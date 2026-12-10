import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/instagram/posts` query parameters. */
export const zInstagramPostsQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A username or @username, a user ID, or a profile link " +
            "(instagram.com/<username>/ with any tab or query, " +
            "/_u/<username>, /stories/<username>/; m.instagram.com, " +
            "instagr.am). Digits are a user ID unless no account has it; " +
            "@digits is a username.",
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
    ...listShape(12),
    ...zCommonShape,
}).strict();
