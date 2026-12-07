import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import {
    CLIP_USAGE_MODEL,
    clipEstimate,
    clipEvidence,
    pollVideoJob,
    submitVideoJob,
    VIDEO_NOTES,
} from "../../schema/video.ts";
import { zImageToVideoBody } from "./schema/inputs.ts";

/** POST /v3/models/videos (image_to_video) — Image to Video */
export default defineEndpoint({
    meta: {
        displayName: "Image to Video",
        summary: "Animate a first-frame image into a 5-30 s video with " +
            "matching sound at 480p-2k with HeyGen Video 1.",
        description: "Bring a still image to life: heygen-video-1 " +
            "(HeyGen's model built on MiniMax H3) starts from your picture " +
            "and follows the prompt for motion, camera and sound; dialogue " +
            "in double quotes is voiced. 5 to 30 seconds at 480p, 768p, " +
            "1080p or 2k. The output follows the image's shape, not to the " +
            "pixel. Billed per second of output at the text-to-video " +
            "rates: $0.02 at 480p, $0.035 at 768p and $0.075 at 1080p or " +
            "2k, at any length. Use reference-to-video to " +
            "combine several images, videos or audio.",
        docsUrl: "https://developers.heygen.com/docs/models/heygen-video",
        categories: ["video-generation"],
        notes: [
            ...VIDEO_NOTES,
            "A clip over 15 seconds needs prompt_enhancement quality or " +
            "turbo; ultraquality and disabled are refused.",
            "duration auto reserves the 30-second ceiling up front; the " +
            "run is billed at the resolved length.",
            "The output follows the image's shape, not its exact " +
            "proportions. A 9:16 image comes out 480x832 at 480p, 768x1344 " +
            "at 768p and 1080x1890 at 1080p; a 16:9 image 832x480 at 480p. " +
            "For exactly 1080x1920, scale the video afterwards.",
        ],
    },
    /** Three modes share one wire path, so each pins its own identity. */
    endpoint: "/v1/video/heygen-video-1-i2v",
    request: { method: "POST", path: "/v3/models/videos" },
    input: {
        schema: {
            // The same three tightenings as text-to-video, for the same
            // reasons: vendor constants defaulted, the rate selector
            // required, HeyGen's own duration default materialized.
            body: zImageToVideoBody.required({ resolution: true }).extend({
                model: zImageToVideoBody.shape.model.unwrap()
                    .default("heygen-video-1"),
                mode: zImageToVideoBody.shape.mode.unwrap()
                    .default("image_to_video"),
                duration: zImageToVideoBody.shape.duration.unwrap().default(5),
            }),
            queryParams: z.strictObject({}),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 10_000 },
    lifecycle: { start: submitVideoJob, poll: pollVideoJob },
    usage: {
        model: CLIP_USAGE_MODEL,
        estimate: clipEstimate,
        evidence: clipEvidence,
    },
});
