import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zContentTrendPathParams, zNoQuery } from "./schema/inputs.ts";

/** GET /v1/content-trends/{id} — one content trend in full. */
export default defineEndpoint({
    meta: {
        displayName: "Short-Form Content Trend Details",
        summary: "One video format creators are copying, with its full " +
            "30-day series and every example video.",
        description: "One published Content Trend (a video format, " +
            "template or meme creators are remaking on TikTok, YouTube " +
            "Shorts and Instagram Reels) with everything Virlo holds on it: " +
            "what the format is and how to make it, its lifecycle stage, " +
            "the full 30-day series, brand-safety rating, fit by client " +
            "type and all example videos (up to 16). Take the `id` from " +
            "virlo#v1/content-trends.",
        docsUrl:
            "https://dev.virlo.ai/docs/content-trends#get-one-content-trend",
        notes: [
            "5 credits per call.",
            "An unknown or unpublished id is a vendor 404, not charged. An " +
            "id merged into another trend is a 404 whose `merged_into` " +
            "names the trend to use instead.",
        ],
    },
    request: { method: "GET", path: "/v1/content-trends/{id}" },
    input: {
        schema: { pathParams: zContentTrendPathParams, queryParams: zNoQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 5 },
        },
    },
});
