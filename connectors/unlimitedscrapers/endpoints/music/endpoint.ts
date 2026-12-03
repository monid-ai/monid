import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMusicQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/music — 8 credits ($0.0008) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Music",
        summary:
            "$0.0008/call: one TikTok song or sound \u2014 title, author, " +
            "duration, cover, play URL.",
        description: "$0.0008 per call. Returns one TikTok song (sound): id, " +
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
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned data, $0.0008",
            consumes: { credit: "default", amount: 8 },
        },
    },
});
