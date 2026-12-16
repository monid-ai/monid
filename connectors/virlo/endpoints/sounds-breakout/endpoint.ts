import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSoundsBreakoutQuery } from "./schema/inputs.ts";

/** GET /v1/sounds/breakout — sounds growing fastest from a small start. */
export default defineEndpoint({
    meta: {
        displayName: "Breakout Short-Form Sounds",
        summary: "Sounds on TikTok, Shorts and Reels jumping from a small " +
            "base to a burst of videos this week.",
        description: "Sounds accelerating fastest from a small base, " +
            "ranked by acceleration: videos using the sound in the last 7 " +
            "days against its weekly average over the 4 weeks before " +
            "(e.g. about 2 a week to 40 this week). Only real breakouts: " +
            "at least 2x acceleration from a small but real base. Each " +
            "sound carries its title, artist, platform and recent and " +
            "prior video counts. Suited to finding a sound before it " +
            "peaks; for the biggest sounds by volume use " +
            "virlo#v1/sounds/trending.",
        docsUrl: "https://dev.virlo.ai/docs/sounds#breakout-sounds",
        notes: ["25 credits per call (one page)."],
    },
    request: { method: "GET", path: "/v1/sounds/breakout" },
    input: { schema: { queryParams: zSoundsBreakoutQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
