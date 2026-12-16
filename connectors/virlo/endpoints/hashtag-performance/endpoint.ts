import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zHashtagPathParams,
    zHashtagPerformanceQuery,
} from "./schema/inputs.ts";

/** GET /v1/hashtags/{hashtag}/performance — one hashtag's numbers. */
export default defineEndpoint({
    meta: {
        displayName: "Hashtag Performance",
        summary: "One hashtag's video count and views across TikTok, " +
            "Shorts and Reels, all-time or for a date range.",
        description: "Totals and averages for one hashtag across TikTok, " +
            "YouTube Shorts and Instagram Reels combined: how many videos " +
            "used it and their total and average views, all-time or for a " +
            "date range of up to 90 days. Works for hashtags outside the " +
            "top 100. Suited to checking whether a hashtag is worth using " +
            "or comparing two hashtags.",
        docsUrl: "https://dev.virlo.ai/docs/hashtags#one-hashtags-performance",
        notes: ["5 credits per call."],
    },
    request: { method: "GET", path: "/v1/hashtags/{hashtag}/performance" },
    input: {
        schema: {
            pathParams: zHashtagPathParams,
            queryParams: zHashtagPerformanceQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 5 },
        },
    },
});
