import { z } from "zod";

/**
 * youtube/comments/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/youtube/comments/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYoutubeCommentsListOptions = z.strictObject({
    "video": z.string().min(11).max(500).describe(
        'The video: its id (11 letters, digits, - or _) or any of its links (youtube.com/watch?v=..., youtu.be/..., /shorts/..., /live/..., /embed/...). Examples: "e3OV3LnrS7o", "https://www.youtube.com/watch?v=dQw4w9WgXcQ".',
    ),
    "comment": z.string().min(18).max(600).describe(
        "A comment of the video, to list its replies (10 a page, oldest first) instead of the video's comments: its id (`id` of a record, Ug...) or its link (watch?v=...&lc=Ug...). A reply's id lists its thread's replies. Example: \"UgxAql95_2yQOWVUsad4AaABAg\".",
    ).optional(),
    "sort": z.enum(["top", "newest"]).describe(
        "The order of the video's comments, as its sort menu: top, YouTube's own order of the most relevant (the creator's pinned comment first); newest, the latest first (a pinned comment stays first). Replies come oldest first. Default: \"top\".",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,12000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the video, sort and comment it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
