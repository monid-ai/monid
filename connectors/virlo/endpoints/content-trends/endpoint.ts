import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zContentTrendsQuery } from "./schema/inputs.ts";

/** GET /v1/content-trends — video formats creators are copying. */
export default defineEndpoint({
    meta: {
        displayName: "Short-Form Content Trends",
        summary: "Video formats and memes creators are copying now on " +
            "TikTok, Shorts and Reels, reviewed by Virlo.",
        description: "The video formats, templates and memes creators are " +
            "copying right now on TikTok, YouTube Shorts and Instagram " +
            "Reels, each reviewed by Virlo: what the format is, how to make " +
            "it, its lifecycle stage (new, rising, peaking, fading), how " +
            "many creators used it in the last 7 days, a 30-day series, " +
            "brand-safety rating, fit by client type, whether it is a sound " +
            "meme or made with an AI tool, and example videos. Filter by " +
            "platform, stage, language, region, brand safety and client " +
            "fit. Content Trends are formats to make; for subjects people " +
            "are talking about use virlo#v1/topic-trends/today.",
        docsUrl: "https://dev.virlo.ai/docs/content-trends#list-content-trends",
        notes: [
            "25 credits per call (one page).",
            "The last 7 days of a trend's series are still being counted, " +
            "so a dip there is not a decline.",
        ],
    },
    request: { method: "GET", path: "/v1/content-trends" },
    input: { schema: { queryParams: zContentTrendsQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 25 },
        },
    },
});
