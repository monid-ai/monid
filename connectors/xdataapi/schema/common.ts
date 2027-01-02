import { z } from "zod";

/** A numeric X id. Always a string: tweet ids are above 2^53. */
const zNumericId = z.string().regex(/^[0-9]{1,19}$/);

export const zTweetPathParams = z.object({
    id: zNumericId.describe("Tweet id, the number at the end of its URL."),
}).strict();

export const zListPathParams = z.object({
    id: zNumericId.describe("List id, the number in x.com/i/lists/<id>."),
}).strict();

export const zUserIdPathParams = z.object({
    id: zNumericId.describe(
        "Numeric X user id. It stays the same when the handle changes.",
    ),
}).strict();

export const zUserPathParams = z.object({
    user: z.string().regex(/^(@?[A-Za-z0-9_]{1,15}|[0-9]{1,19})$/).describe(
        'Handle, with or without @, or numeric user id, e.g. "github" or ' +
            '"13334762".',
    ),
}).strict();

export const zHandle = z.string().regex(/^@?[A-Za-z0-9_]{1,15}$/);

export const zUserIds = z.array(zNumericId).min(1);

export const zTweetIds = z.array(zNumericId).min(1).max(100);

export const zCursor = z.string().min(1).describe(
    "`next_cursor` of the previous page. Opaque.",
).optional();

/** Page size, up to the endpoint's own maximum. */
export const zCount = (max: number) => z.number().int().min(1).max(max);

export const zReplies = z.boolean().describe(
    "true: the Replies tab, with the user's replies. false (the default): " +
        "the Posts tab, with no replies.",
).optional();

export const zSinceId = zNumericId.describe(
    "Only tweets newer than this tweet id. Send the newest id already held.",
).optional();

export const zSince = z.string().min(1).describe(
    "Only tweets created at this time or later: RFC 3339 " +
        '("2026-12-20T14:00:00Z") or Unix seconds.',
).optional();
