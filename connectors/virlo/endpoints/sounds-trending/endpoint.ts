import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSoundsTrendingQuery } from "./schema/inputs.ts";

/** GET /v1/sounds/trending — the sounds most used in recent videos. */
export default defineEndpoint({
    meta: {
        displayName: "Trending Short-Form Sounds",
        summary: "Sounds and songs most used in recent TikTok, Shorts and " +
            "Reels videos.",
        description: "The sounds and songs used in the most short-form " +
            "videos over the last 7 or 30 days on TikTok, YouTube Shorts " +
            "and Instagram Reels, or the all-time leaders by usage. Each " +
            "sound comes with its title, artist, platform, cover and play " +
            "links, and video counts. Filter by platform, or to TikTok " +
            "commerce music cleared for brand use.",
        docsUrl: "https://dev.virlo.ai/docs/sounds#trending-sounds",
        notes: [
            "25 credits per call (one page).",
            "On videos_7d, videos_30d and video_count the total is not " +
            "computed: page with `has_next_page`.",
        ],
    },
    request: { method: "GET", path: "/v1/sounds/trending" },
    input: { schema: { queryParams: zSoundsTrendingQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
