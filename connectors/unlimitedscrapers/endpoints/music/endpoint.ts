import { defineEndpoint } from "@shared/core";
import { zObjectOutput, zTikTokSound } from "../../schema/outputs.ts";
import { zMusicQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/music (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Music",
        summary:
            "$0.0005/call: one TikTok sound with every field TikTok returns: title, " +
            "author, duration, cover, play URL.",
        description:
            "$0.0005 per call. Returns one TikTok sound: TikTok's full music object, " +
            "every field TikTok returns: id (numeric; read id_str), id_str, title, " +
            "author, album, duration (seconds), is_original, user_count, owner_id, " +
            "owner_handle, play_url, covers and the rest. Input: numeric music_id (a " +
            "video's music.id_str) or a tiktok.com/music/... URL; fields=clean for a " +
            "compact shape. For the videos that use it, use " +
            "unlimitedscrapers#tiktok/music/videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "The sound is read from a video that uses it, so user_count and owner " +
            "fields can be 0 or empty.",
            "A sound that doesn't exist (removed, or no video uses exactly this " +
            "music_id) returns 404 not_found, uncharged.",
        ],
    },
    request: { method: "GET", path: "/tiktok/music" },
    input: { schema: { queryParams: zMusicQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zObjectOutput(zTikTokSound) },
});
