import { z } from "zod";

/**
 * youtube/videos/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/youtube/videos/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYoutubeVideosListOptions = z.strictObject({
    "channel": z.string().min(1).max(300).describe(
        'The channel: its id (UC followed by 22 letters, digits, - or _), its handle (@name) or the address of any of its pages (https://www.youtube.com/@name, /channel/UC..., /c/name, /user/name, or a tab\'s address). A handle or an address is first resolved to the channel\'s id, as YouTube\'s app follows a link: no extra credit. Examples: "@ynteractiveAI", "UCr9pRlsueSAVJIFmMntRv0A".',
    ),
    "tab": z.enum(["videos", "shorts", "live"]).describe(
        'The channel\'s tab to list: its videos, its shorts, or its live streams (those past, live now and scheduled). A channel without the tab (no shorts, never live) gives an empty page. Default: "videos".',
    ).optional(),
    "sort": z.enum(["latest", "popular", "oldest"]).describe(
        "The tab's order, as its chips above the list say it: the newest first, the most viewed first, or the oldest first. Another order than latest is the chip's click, a second call to YouTube for the same credit. Default: \"latest\".",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,20000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the list it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
