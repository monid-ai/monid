import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/x/posts` query parameters. */
export const zXPostsQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "An X account: a username (@ optional, any case), a user ID, or a " +
            "profile link: x.com/<username> with any tab, " +
            "twitter.com/<username>, mobile.twitter.com/<username>, " +
            "x.com/i/user/<id>, x.com/intent/user or /intent/follow with " +
            "?screen_name=<name> or ?user_id=<id>. A number is a user ID " +
            "unless no account has it; @123 is a username.",
    ),
    sort: z.enum(["newest", "popular"]).describe(
        "Order of the results. popular: X's selection of about a hundred " +
            "of the account's most liked posts, in one page. X shows each " +
            "account by only one of the two: see the notes. Default: newest.",
    ).optional(),
    media: z.enum(["any", "image", "video"]).describe(
        "Only the account's own posts, no reposts, with media: any (a " +
            "photo, video or GIF), image (photos) or video (a video or GIF).",
    ).optional(),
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
    ...listShape(100),
    ...zCommonShape,
}).strict();
