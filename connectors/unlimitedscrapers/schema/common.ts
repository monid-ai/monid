import { z } from "zod";

/** Shared query-param fragments for the UnlimitedScrapers endpoint schemas —
 *  the vendor mirror of https://unlimitedscrapers.com/llms.txt and
 *  https://api.unlimitedscrapers.com/openapi.json (v2, 2026-12-14).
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

/** Free-text search query. The vendor caps it at 200 UTF-8 BYTES; the
 *  gate caps 200 CHARACTERS: JSON Schema's maxLength counts characters and
 *  a `.refine` does not survive compilation (DEVELOPMENT.md), so the
 *  description states the byte cap. A longer non-ASCII query reaches the
 *  vendor, which answers a free 400 `bad_request`. */
export const zQuery = z.string().min(1).max(200).describe(
    "Search keywords, up to 200 bytes (UTF-8; about 66 Chinese or Japanese " +
        "characters).",
);

/** The vendor's documented raw switch on every TikTok endpoint. */
export const zRaw = z.boolean().describe(
    "true returns TikTok's whole answer for the call unchanged in `data` " +
        "(the full response body, not just the items). Paging, price and " +
        "errors are unchanged. Rarely needed: the default already returns " +
        "every field of each item.",
);

/** v2's shape switch on every TikTok endpoint (the vendor's `fields`). */
export const zFields = z.enum(["full", "clean"]).describe(
    "full (default): every field TikTok returns for each item. clean: a " +
        "compact fixed shape (ids, text, counts, author, music, hashtags, " +
        "url), about 10-70x smaller; use it when those fields are enough. " +
        "Same price either way.",
);

/** Hashtag name (a leading # is ignored, max 100 chars). */
export const zHashtagName = z.string().regex(/^#?[^\s#]{1,100}$/).describe(
    "Hashtag name without the #, e.g. 'pasta'. It must match a hashtag " +
        "exactly; a name that does not is a billed call that finds nothing. " +
        "Send this OR ch_id.",
);

/** TikTok's numeric hashtag (challenge) id. */
export const zChId = z.string().regex(/^\d+$/).describe(
    "Numeric hashtag id (`id` from hashtag/search or hashtag). Send this " +
        "OR hashtag; it skips the name lookup.",
);

/** A sound: TikTok's numeric music id, or its tiktok.com/music page URL
 *  (the vendor accepts both). */
export const zMusicId = z.string().regex(
    /^(?:[0-9]{1,32}|(?:https?:\/\/)?(?:[A-Za-z0-9-]+\.)*tiktok\.com\/music\/\S+)$/,
).describe(
    "Numeric sound id (a post's `music.id_str`) or a " +
        "tiktok.com/music/<title>-<id> URL, e.g. " +
        "'https://www.tiktok.com/music/original-sound-7200000000000000001'.",
);

/** TikTok's opaque secure user id (`sec_uid`), max 256 characters. */
export const zSecUserId = z.string().min(1).max(256).describe(
    "The account's sec_uid (from unlimitedscrapers#tiktok/profile). " +
        "Optional: a username lookup fills it in; pass it alongside " +
        "user_id.",
);
