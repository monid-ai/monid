import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    pollVideoJob,
    submitVideoJob,
    VIDEO_NOTES,
} from "../../schema/video.ts";
import { zReferenceToVideoBody } from "./schema/inputs.ts";

/** POST /v3/models/videos (reference_to_video) — Reference to Video */
export default defineEndpoint({
    meta: {
        displayName: "Reference to Video",
        summary: "Generate a 5-15 s video with sound guided by up to 9 " +
            "reference images, 3 videos and 3 audio clips, with HeyGen " +
            "Video 1.",
        description: "Keep characters, products, places, motion or voices " +
            "consistent: heygen-video-1 (HeyGen's model built on MiniMax " +
            "H3) generates a clip guided by reference images, videos and " +
            "audio that the prompt names by position (<Picture 1>, " +
            "<Video 1>, <Audio 1>). 5 to 15 seconds at 480p, 768p, 1080p " +
            "or 2k. Billed per second: $0.025 at 480p, $0.05 at 768p, " +
            "$0.08 at 1080p and $0.095 at 2k, for the output and, at the " +
            "same rate, for the reference-video seconds HeyGen reads. Each " +
            "reference image after the first two adds $0.04; reference " +
            "audio is free.",
        docsUrl: "https://developers.heygen.com/docs/models/heygen-video",
        categories: ["video-generation"],
        notes: [
            ...VIDEO_NOTES,
            "Pass at least one reference image or reference video; HeyGen " +
            "refuses a request with no reference.",
            "HeyGen takes at most 15 references in total across images, " +
            "videos and audio.",
            "Reference videos share one 15-second budget: when their " +
            "combined length fits, all of it is read; otherwise each keeps " +
            "up to its first five seconds and the rest of the budget is " +
            "shared. A run with any reference video reserves the full 15 " +
            "seconds up front and is billed for the seconds read.",
            "At 1080p and 2k aspect_ratio must be 16:9 or 9:16.",
            "duration auto reserves the 15-second ceiling up front; the " +
            "run is billed at the resolved length.",
        ],
    },
    /** Three modes share one wire path, so each pins its own identity. */
    endpoint: "/v1/video/heygen-video-1-r2v",
    request: { method: "POST", path: "/v3/models/videos" },
    input: {
        schema: {
            // The same three tightenings as text-to-video. "At least one
            // reference image or video" stays a note: it is a cross-field
            // rule, and a union of required arms would drop the `duration`
            // default the estimate reads (design D4).
            body: zReferenceToVideoBody.required({ resolution: true })
                .extend({
                    model: zReferenceToVideoBody.shape.model.unwrap()
                        .default("heygen-video-1"),
                    mode: zReferenceToVideoBody.shape.mode.unwrap()
                        .default("reference_to_video"),
                    duration: zReferenceToVideoBody.shape.duration.unwrap()
                        .default(5),
                }),
            queryParams: z.strictObject({}),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 10_000 },
    lifecycle: { start: submitVideoJob, poll: pollVideoJob },
    usage: {
        /** Output seconds and reference-video seconds bill at ONE rate per
         *  resolution, so one line per resolution carries both. HeyGen's
         *  list rates from 2026-12-02 (Linear MON-773). The reference
         *  image rate is not in that notice and stays at v1's $0.04 until
         *  a receipt says otherwise. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                "480p_second": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.025 },
                    label: "480p seconds",
                    description:
                        "output seconds at 480p, plus reference-video seconds read",
                },
                "768p_second": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.05 },
                    label: "768p seconds",
                    description:
                        "output seconds at 768p, plus reference-video seconds read",
                },
                "1080p_second": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.08 },
                    label: "1080p seconds",
                    description:
                        "output seconds at 1080p, plus reference-video seconds read",
                },
                "2k_second": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.095 },
                    label: "2k seconds",
                    description:
                        "output seconds at 2k, plus reference-video seconds read",
                },
                "reference_image": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.04 },
                    label: "reference images",
                    description:
                        "reference images beyond the first 2, which are free",
                },
            },
        },
        /** The requested length (`auto`: the 15-second ceiling), plus the
         *  whole 15-second reference-video budget when any video is
         *  passed, since the seconds HeyGen will read are not knowable
         *  before the run. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const seconds = (body.duration === "auto" ? 15 : body.duration) +
                ((body.reference_videos?.length ?? 0) > 0 ? 15 : 0);
            const images = Math.max(
                0,
                (body.reference_images?.length ?? 0) - 2,
            );
            const imageLine = images > 0 ? { "reference_image": images } : {};
            if (body.resolution === "480p") {
                return { counts: { "480p_second": seconds, ...imageLine } };
            }
            if (body.resolution === "768p") {
                return { counts: { "768p_second": seconds, ...imageLine } };
            }
            if (body.resolution === "1080p") {
                return { counts: { "1080p_second": seconds, ...imageLine } };
            }
            return { counts: { "2k_second": seconds, ...imageLine } };
        },
        /** HeyGen's resolved `duration` plus the reference-video seconds
         *  it reports reading, added as they are: HeyGen bills the read
         *  seconds unrounded (receipt of 2026-12-01). The fold rounds the
         *  line's total up to a whole second once, which is the finest a
         *  SECOND line can bill. The image count is the request's: HeyGen
         *  reports none. A job reporting no seconds at all bills zero,
         *  images included, rather than guessing. */
        evidence: ({ data, utils, logger }) => {
            const body = data.input.body;
            // HeyGen writes absent fields as `null`, which `optionalNum`
            // refuses: read with `optionalGet` and test the type.
            const output = utils.json.optionalGet(
                data.output,
                "$.data.duration",
            );
            const read = utils.json.optionalGet(
                data.output,
                "$.data.input_video_duration",
            );
            const seconds =
                (typeof output === "number" && output > 0 ? output : 0) +
                (typeof read === "number" && read > 0 ? read : 0);
            if (seconds === 0) {
                logger.warn(
                    "heygen video completed without a duration, billing zero",
                    {},
                );
            }
            const images = seconds === 0 ? 0 : Math.max(
                0,
                (body.reference_images?.length ?? 0) - 2,
            );
            const imageLine = images > 0 ? { "reference_image": images } : {};
            if (body.resolution === "480p") {
                return { counts: { "480p_second": seconds, ...imageLine } };
            }
            if (body.resolution === "768p") {
                return { counts: { "768p_second": seconds, ...imageLine } };
            }
            if (body.resolution === "1080p") {
                return { counts: { "1080p_second": seconds, ...imageLine } };
            }
            return { counts: { "2k_second": seconds, ...imageLine } };
        },
    },
});
