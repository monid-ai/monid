import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokGetVideoQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Get Video",
        summary:
            "Get a TikTok video by URL: views, likes, comments, shares and caption.",
        description:
            "Get a TikTok video or photo post by URL: views, likes, comments, shares, caption, music and author.",
        notes: [
            "Set `get_transcript=true` to include WEBVTT captions when available.",
        ],
        docsUrl: "https://tapline.sh/docs/tiktok",
        categories: ["tiktok"],
    },
    endpoint: "/tiktok/video",
    request: { method: "GET", path: "/v1/tiktok/video" },
    input: { schema: { queryParams: zTiktokGetVideoQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
