import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokGetVideoQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Get Video",
        summary: "Returns one video or photo post as `video`.",
        description:
            "Returns one video or photo post as `video`. Set `get_transcript=true` to include WEBVTT captions when available.",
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
