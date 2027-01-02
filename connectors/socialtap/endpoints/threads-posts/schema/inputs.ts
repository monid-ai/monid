import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/threads/posts` query parameters. */
export const zThreadsPostsQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A username or @username, a numeric account ID, or a profile link " +
            "(threads.com/@<username> with /replies, /reposts or /media and " +
            "any query; threads.net too). 5 or more digits are an account " +
            "ID; @digits is a username.",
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
    ...listShape(25),
    ...zCommonShape,
}).strict();
