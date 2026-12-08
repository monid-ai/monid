import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/tiktok/posts` query parameters. */
export const zTiktokPostsQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A TikTok username, with or without the @, a profile link " +
            "(tiktok.com/@<username>, tiktok.com/share/user/<id>), a numeric " +
            "user ID or a secUid (MS4wLjABAAAA…). Not a vm.tiktok.com share " +
            "link.",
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
    ...listShape(15),
    ...zCommonShape,
}).strict();
