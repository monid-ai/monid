import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVideosDigestQuery } from "./schema/inputs.ts";

/** GET /v1/videos/digest — the most-viewed videos of the last 48 hours. */
export default defineEndpoint({
    meta: {
        displayName: "Most-Viewed Short-Form Videos (48h)",
        summary: "The most-viewed TikTok, YouTube Shorts and Instagram " +
            "Reels videos from the last 48 hours.",
        description: "One list of the most-viewed short-form videos posted " +
            "in the last 24 to 48 hours across TikTok, YouTube Shorts and " +
            "Instagram Reels, sorted by views, with each video's URL, " +
            "creator, counts, hashtags and transcript. Sorted by views " +
            "alone, so TikTok often takes most spots and very new videos " +
            "rarely make it. For videos on a topic, ranked by Virality " +
            "Score, use virlo#v1/search/videos.",
        docsUrl: "https://dev.virlo.ai/docs/videos#get-top-videos",
        notes: ["25 credits per call."],
    },
    request: { method: "GET", path: "/v1/videos/digest" },
    input: { schema: { queryParams: zVideosDigestQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
