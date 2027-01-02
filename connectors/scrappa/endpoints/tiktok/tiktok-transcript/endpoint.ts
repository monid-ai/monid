import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zTiktokTranscriptQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/transcript — TikTok Video Transcript. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Transcript",
        summary:
            "Get the full transcript of a TikTok video: text, timed segments and every available caption language.",
        description:
            "Get the spoken text of a TikTok video from its captions: the full transcript, the timed segments in seconds and the list of caption languages the video offers, optionally in a chosen language. Suited to summarising videos, content search and accessibility. A video without captions answers 404 `no_captions` and costs nothing. Find videos with scrappa#tiktok/user/posts.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_transcript",
        categories: ["tiktok", "video-search"],
        notes: [
            "Send either `url` (a video URL or short link) or `video_id` (digits), not both: with both the vendor answers 422. `language` is a code such as `en`, `de` or `en-US`; it defaults to the video's own language.",
            "A video without captions answers 404 `no_captions`, and a language the video lacks answers 404 `language_not_available`. Both are free.",
        ],
    },
    request: { method: "GET", path: "/tiktok/transcript" },
    input: {
        schema: {
            queryParams: z.union([
                zTiktokTranscriptQueryParams.required({ url: true }),
                zTiktokTranscriptQueryParams.required({ video_id: true }),
            ]).describe("Provide at least one of url or video_id."),
        },
    },
});
