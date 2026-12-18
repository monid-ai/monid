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
import { zTextToVideoBody } from "./schema/inputs.ts";

/** POST /v3/models/videos (text_to_video) — Text to Video */
export default defineEndpoint({
    meta: {
        displayName: "Text to Video",
        summary: "Generate a 5-30 s video with matching sound from a text " +
            "prompt at 480p-2k with HeyGen Video 1.",
        description: "Turn a text prompt into a video clip with generated " +
            "sound (dialogue, effects, ambience, music) using " +
            "heygen-video-1, HeyGen's model built on MiniMax H3. 5 to 30 " +
            "seconds at 480p, 768p, 1080p or 2k, in 21:9 to 9:16. Spoken " +
            "lines in double quotes are voiced; duration auto sizes the " +
            "clip to the dialogue. Billed per second of output: $0.02 at " +
            "480p, $0.035 at 768p and $0.075 at 1080p or 2k, at any " +
            "length. Use image-to-video to start from a " +
            "picture, reference-to-video to keep a character, place or " +
            "voice consistent.",
        docsUrl: "https://developers.heygen.com/docs/models/heygen-video",
        categories: ["video-generation"],
        notes: [
            ...VIDEO_NOTES,
            "A clip over 15 seconds needs prompt_enhancement quality or " +
            "turbo; ultraquality and disabled are refused.",
            "At 1080p and 2k aspect_ratio must be 16:9 or 9:16.",
            "duration auto reserves the 30-second ceiling up front; the " +
            "run is billed at the resolved length.",
            "16:9 and 9:16 are not exact. 9:16 comes out 480x832 at 480p, " +
            "768x1344 at 768p, 1080x1890 at 1080p and 1536x2688 at 2k; " +
            "16:9 is the same turned sideways. For exactly 1080x1920 or " +
            "1920x1080, scale the video afterwards.",
        ],
    },
    /** Three modes share one wire path, so each pins its own identity. */
    endpoint: "/v1/video/heygen-video-1-t2v",
    request: { method: "POST", path: "/v3/models/videos" },
    input: {
        schema: {
            // `model` and `mode` are vendor-required constants. `resolution`
            // selects the rate line and has no default here, so a missing
            // one is a validation error, not a mispriced run. `duration`
            // takes HeyGen's own default so the estimate reads what is sent.
            body: zTextToVideoBody.required({ resolution: true }).extend({
                model: zTextToVideoBody.shape.model.unwrap()
                    .default("heygen-video-1"),
                mode: zTextToVideoBody.shape.mode.unwrap()
                    .default("text_to_video"),
                duration: zTextToVideoBody.shape.duration.unwrap().default(5),
            }),
            queryParams: z.strictObject({}),
        },
    },
    // v1: requestTimeoutMs 30_000 / runTimeoutMs 1_800_000 / pollIntervalMs
    // 10_000.
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 10_000 },
    lifecycle: { start: submitVideoJob, poll: pollVideoJob },
    usage: {
        model: CLIP_USAGE_MODEL,
        estimate: clipEstimate,
        evidence: clipEvidence,
    },
});
