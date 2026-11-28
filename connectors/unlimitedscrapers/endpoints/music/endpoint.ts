import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zMusicQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/music — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Music",
        summary:
            "$0.0005/call: one TikTok song or sound \u2014 title, author, " +
            "duration, cover, play URL.",
        description: "$0.0005 per call. Returns one TikTok song (sound): id, " +
            "title, author, album, duration_s, is_original, user_count, " +
            "cover, play_url and owner {user_id, username, nickname}. " +
            "Input: numeric music_id (a video's music.id). For the videos " +
            "that use it, use unlimitedscrapers#tiktok/music/videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "The song is read from a video that uses it, so user_count " +
            "and owner can be 0 or null.",
        ],
    },
    request: { method: "GET", path: "/tiktok/music" },
    input: { schema: { queryParams: zMusicQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
