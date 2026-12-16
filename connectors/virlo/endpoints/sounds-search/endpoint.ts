import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSoundsSearchQuery } from "./schema/inputs.ts";

/** GET /v1/sounds/search — find sounds by title. */
export default defineEndpoint({
    meta: {
        displayName: "Search Short-Form Sounds",
        summary: "Find TikTok, Shorts and Reels sounds by title, most used " +
            "first.",
        description: "Finds sounds whose title contains the text you send " +
            "(case-insensitive, not fuzzy), across TikTok, YouTube Shorts " +
            "and Instagram Reels, ordered by how many videos use them. Each " +
            "sound carries its id, title, artist, platform and usage " +
            "counts. Suited to checking how a song or audio is being used; " +
            "for what is rising use virlo#v1/sounds/trending or " +
            "virlo#v1/sounds/breakout.",
        docsUrl: "https://dev.virlo.ai/docs/sounds#search-sounds",
        notes: [
            "10 credits per call (one page).",
            "A query without a word of 3 or more letters or digits is a " +
            "vendor 400, not charged. A typo finds nothing.",
        ],
    },
    request: { method: "GET", path: "/v1/sounds/search" },
    input: { schema: { queryParams: zSoundsSearchQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 10 },
        },
    },
});
