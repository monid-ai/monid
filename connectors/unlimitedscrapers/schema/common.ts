import { z } from "zod";

/** Shared query-param fragments for the UnlimitedScrapers endpoint schemas —
 *  the vendor mirror of https://unlimitedscrapers.com/llms.txt (2026-11-28).
 *  Only what two or more endpoints use lives here. Every endpoint is a GET,
 *  so every field is a query parameter. */

/** A TikTok handle; the vendor strips a leading `@` and accepts
 *  `[A-Za-z0-9._]{1,64}`. */
export const zUsername = z.string().regex(/^@?[A-Za-z0-9._]{1,64}$/).describe(
    "TikTok handle without the @, e.g. 'tiktok'. Send this OR user_id.",
);

/** TikTok's numeric user id (string, as ids exceed 2^53). */
export const zUserId = z.string().regex(/^\d+$/).describe(
    "Numeric TikTok user id, e.g. '107955'. Send this OR username; it " +
        "skips the username lookup, so it is slightly faster.",
);

/** TikTok's numeric video id. */
export const zVideoId = z.string().regex(/^\d+$/).describe(
    "Numeric video id from the video URL (the digits after /video/). " +
        "Send this OR url.",
);

/** A tiktok.com video URL (vm.tiktok.com / vt.tiktok.com short links
 *  resolve server-side). */
export const zVideoUrl = z.string().regex(
    /^(?:https?:\/\/)?(?:[A-Za-z0-9-]+\.)*tiktok\.com\/\S*$/,
).describe(
    "Full TikTok video URL, e.g. " +
        "'https://www.tiktok.com/@tiktok/video/7106594312292453675'; " +
        "vm.tiktok.com short links work. Send this OR video_id.",
);

/** Opaque page cursor, passed back exactly as the previous page returned
 *  it. */
export const zCursor = z.string().min(1).describe(
    "Cursor from the previous page's `cursor` field, passed back " +
        "unchanged (opaque; never build one). Omit for the first page.",
);

/** Page size, bounded per endpoint (vendor default 30 unless stated). */
export const zCount = (max: number, note = "default 30") =>
    z.number().int().min(1).max(max).describe(
        `Items per page, 1-${max} (${note}).`,
    );

/** Free-text search query (vendor cap: 200 characters). */
export const zQuery = z.string().min(1).max(200).describe(
    "Search keywords, up to 200 characters.",
);

/** The vendor's documented raw switch on every TikTok endpoint. */
export const zRaw = z.boolean().describe(
    "true returns TikTok's own decoded JSON unchanged in `data` instead of " +
        "the clean items. Much larger; only for fields the clean shape " +
        "omits.",
);

/** Hashtag name (a leading # is ignored, max 100 chars). */
export const zHashtagName = z.string().regex(/^#?[^\s#]{1,100}$/).describe(
    "Hashtag name without the #, e.g. 'pasta'. An exact match is used, " +
        "else the top search result. Send this OR ch_id.",
);

/** TikTok's numeric hashtag (challenge) id. */
export const zChId = z.string().regex(/^\d+$/).describe(
    "Numeric hashtag id (`id` from hashtag/search or hashtag). Send this " +
        "OR hashtag; it skips the name lookup.",
);

/** TikTok's numeric music id. */
export const zMusicId = z.string().regex(/^\d+$/).describe(
    "Numeric song id, e.g. a post's `music.id`.",
);
