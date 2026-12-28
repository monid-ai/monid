import { z } from "zod";
import {
    type HookLogger,
    type Json,
    type LifecycleOutcome,
    type LifecycleStartData,
    type LifecycleTickData,
    type LifecycleUtils,
    Unit,
    UsageModelKind,
} from "@shared/core";

/**
 * HeyGen Video 1 (`heygen-video-1`): what the three mode endpoints share.
 * One wire route serves all three (`POST /v3/models/videos`, read back on
 * `GET /v3/models/videos/{video_id}`), so the submit and the poll are
 * authored once here and intern one fnTable entry each. Text-to-video and
 * image-to-video also share one rate card, so their model and its two
 * quantity fns live here too; reference-to-video bills differently and
 * owns its own.
 *
 * NOT MIRRORED, on every mode: `callback_url` / `callback_id` (the run is
 * polled, and a caller-supplied URL HeyGen posts to is a request-forgery
 * seam) and `end_user_id` (it attributes usage inside the operator's
 * HeyGen account, so a caller-chosen value would mislabel it).
 */

/** The model every mode names. A vendor-required constant: the binding
 *  defaults it, so a caller may leave it out. */
export const zVideoModel = z.literal("heygen-video-1").describe(
    "The video model. Only heygen-video-1 exists.",
);

export const VIDEO_RESOLUTIONS = ["480p", "768p", "1080p", "2k"] as const;

export const zPrompt = z.string().min(1).max(16000);

export const zResolution = z.enum(VIDEO_RESOLUTIONS).describe(
    "Output resolution: 480p, 768p, 1080p or 2k. Sets the per-second rate.",
);

export const zPromptEnhancement = z.enum([
    "turbo",
    "quality",
    "disabled",
    "ultraquality",
]).describe(
    "How HeyGen rewrites the prompt before generating: quality (the " +
        "default), turbo, ultraquality, or disabled (your text as written).",
);

export const zSeed = z.number().int().min(0).max(4294967295).describe(
    "Generation seed for repeatable output; random when omitted.",
);

export const CLIP_ASPECT_RATIOS = [
    "21:9",
    "16:9",
    "4:3",
    "1:1",
    "3:4",
    "9:16",
] as const;

/** Whole seconds from 5 up to `maxSeconds`, or `auto`. */
export function zClipDuration(maxSeconds: number) {
    return z.union([
        z.number().int().min(5).max(maxSeconds),
        z.literal("auto"),
    ]);
}

/**
 * The text-to-video and image-to-video card, per second of output by
 * resolution: HeyGen's list rates from 2026-12-02 (Linear MON-773). A
 * clip over 15 seconds bills at the same rate; HeyGen dropped its
 * long-clip rate that day.
 */
export const CLIP_USAGE_MODEL = {
    kind: UsageModelKind.COMPOSITE,
    components: {
        "480p_second": {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            consumes: { credit: "default", amount: 0.02 },
            label: "480p seconds",
            description: "output seconds at 480p",
        },
        "768p_second": {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            consumes: { credit: "default", amount: 0.035 },
            label: "768p seconds",
            description: "output seconds at 768p",
        },
        "1080p_second": {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            consumes: { credit: "default", amount: 0.075 },
            label: "1080p seconds",
            description: "output seconds at 1080p",
        },
        "2k_second": {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            consumes: { credit: "default", amount: 0.075 },
            label: "2k seconds",
            description: "output seconds at 2k",
        },
    },
} as const;

/** The requested length is the promise. `auto` lets HeyGen size the clip,
 *  up to the 30-second ceiling, so it holds the ceiling. */
export const clipEstimate = (
    { data }: {
        data: {
            input: {
                body: {
                    resolution: (typeof VIDEO_RESOLUTIONS)[number];
                    duration: number | "auto";
                };
            };
        };
    },
): { counts: Record<string, number> } => {
    const seconds = data.input.body.duration === "auto"
        ? 30
        : data.input.body.duration;
    return {
        counts: { [data.input.body.resolution + "_second"]: seconds },
    };
};

/** HeyGen's resolved `duration` is the basis. The resolution is read from
 *  the request, which is what the estimate held against. A completed job
 *  that reports no duration bills zero rather than guessing. HeyGen
 *  writes absent fields as `null`, which `optionalNum` refuses, so the
 *  read is `optionalGet` plus a type test. */
export const clipEvidence = (
    { data, utils, logger }: {
        data: {
            input: {
                body: { resolution: (typeof VIDEO_RESOLUTIONS)[number] };
            };
            output: Json;
        };
        utils: {
            json: {
                optionalGet(value: Json, path: string): Json | undefined;
            };
        };
        logger: HookLogger;
    },
): { counts: Record<string, number> } => {
    const duration = utils.json.optionalGet(data.output, "$.data.duration");
    const seconds = typeof duration === "number" && duration > 0 ? duration : 0;
    if (seconds === 0) {
        logger.warn(
            "heygen video completed without a duration, billing zero",
            {},
        );
    }
    return {
        counts: { [data.input.body.resolution + "_second"]: seconds },
    };
};

/**
 * SUBMIT. The validated body goes out as it is: the binding has already
 * materialized `model` and `mode`. `Idempotency-Key` is the run id, so a
 * retried start replays HeyGen's first answer instead of creating, and
 * billing, a second generation.
 *
 * A SUBMIT LEFT UNANSWERED KEEPS THE RUN OPEN (outbound-dev
 * `people/enrich/batch`). One lost in transit may have arrived, and one
 * that meets its own earlier attempt still being accepted answers
 * `409 request_in_progress`: either way a generation may be running, and
 * billed, that no answer has named. Ending the run there, as data or with
 * a throw, would settle nothing beside it. So the run stays `RUNNING` with
 * no video id (`stage: "submit"`) and the poll sends the same submit again
 * under the same key, which HeyGen answers with the first response for 24
 * hours, after `Retry-After` (at least a second, no longer than the
 * 30-minute budget) or 30 seconds. The wait is kept in
 * `state.data.waitedMs`, so the poll can tell a wait the budget cut short.
 * Any other answer to the first submit is HeyGen's answer to it and ends
 * the run as data. The three video docs share `runMs: 1_800_000`, which
 * the submit and the poll repeat: change them together.
 */
export const submitVideoJob = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const res = await utils.request({
        headers: { "Idempotency-Key": data.run.runId + ":submit" },
    }).catch((error) => {
        // Only a call that failed in transit: it may have arrived.
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (
        res === undefined ||
        (res.status === 409 &&
            utils.json.optionalGet(res.body, "$.error.code") ===
                "request_in_progress")
    ) {
        const after = Number(res?.headers["retry-after"]);
        const waitMs = Number.isFinite(after) && after > 0
            ? Math.min(Math.max(Math.ceil(after * 1000), 1_000), 1_800_000)
            : 30_000;
        logger.warn("heygen video submit unanswered", {
            status: res?.status ?? 0,
        });
        return {
            kind: "RUNNING",
            state: { stage: "submit", data: { waitedMs: waitMs } },
            pollAfterMs: waitMs,
        };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const videoId = utils.json.optionalGet(res.body, "$.data.video_id");
    if (typeof videoId !== "string" || videoId === "") {
        // A keyed retry would replay this same answer.
        throw Object.assign(
            new Error("HeyGen video submit returned no video_id"),
            { retriable: false },
        );
    }
    return { kind: "RUNNING", state: { externalRunId: videoId } };
};

/**
 * POLL `GET /v3/models/videos/{video_id}`.
 *   - `completed` settles 200 with HeyGen's envelope.
 *   - `failed` / `cancelled` settle a synthesized 500 with the job, which
 *     the engine zero-bills.
 *   - `pending`, `processing` and any status not listed keep polling:
 *     HeyGen runs a submitted job to completion, so ending the run early
 *     would abandon a generation that is still billed.
 *   - A 408, 429 or 5xx on the read says nothing about the job, so it
 *     keeps polling too. HeyGen states its cooldown in `Retry-After`: a
 *     read sent inside it is refused again and counts against the limit
 *     every caller shares, so the next poll waits that long (1 to 120
 *     seconds). A 429 that states none waits 30 seconds; a 408 or 5xx
 *     that states none keeps the 10-second cadence. Any other non-2xx is
 *     relayed as data.
 *   - While the submit is unanswered (`stage: "submit"`, see the submit)
 *     there is no job to read: the tick sends the same submit again under
 *     the same key. A 202 names the job and the run follows it. One still
 *     unanswered (lost in transit, 408, 429, 5xx, or
 *     `409 request_in_progress`) waits `Retry-After` (at least a second,
 *     no longer than the budget), or 30 seconds. Any other answer is
 *     HeyGen's to that submit and ends the run as data.
 *   - A submit is never sent before its wait ends. The engine cuts a wait
 *     to what the budget has left and polls anyway, and a fn has no
 *     clock, so the time since the start is summed from the engine's
 *     timing (the start's duration, every poll's duration) and the waits
 *     asked for (`state.data.waitedMs`). Within a second of the 30-minute
 *     budget the last wait was cut, and nothing is sent. At most 59
 *     repeats, whatever `Retry-After` says: as many as the 30-second wait
 *     fits in the budget (`timing.attempts` counts them, since every
 *     earlier poll sent one). Either way the run waits out its budget.
 * No stop: HeyGen has no cancel for model videos. A run that reaches its
 * 30-minute budget ends the same way whether or not an answer ever named
 * its job.
 */
export const pollVideoJob = async (
    { data, utils, logger }: {
        data: LifecycleTickData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const state = data.lifecycle.state;
    if (state.stage === "submit") {
        const waited = utils.json.optionalGet(state.data ?? {}, "$.waitedMs");
        const waitedMs = typeof waited === "number" ? waited : 0;
        const elapsedMs = state.timing.startRequestMs +
            state.timing.pollMsTotal + waitedMs;
        if (state.timing.attempts >= 59 || elapsedMs + 1_000 >= 1_800_000) {
            logger.warn("heygen video submit not sent again", {
                repeats: state.timing.attempts,
                elapsedMs,
            });
            return {
                kind: "RUNNING",
                pollAfterMs: Math.max(1_800_000 - elapsedMs, 1_000),
            };
        }
        const sent = await utils.request({
            headers: { "Idempotency-Key": data.run.runId + ":submit" },
        }).catch((error) => {
            if (error?.retriable === true) return undefined;
            throw error;
        });
        if (
            sent === undefined || sent.status === 408 ||
            sent.status === 429 || sent.status >= 500 ||
            (sent.status === 409 &&
                utils.json.optionalGet(sent.body, "$.error.code") ===
                    "request_in_progress")
        ) {
            const after = Number(sent?.headers["retry-after"]);
            const waitMs = Number.isFinite(after) && after > 0
                ? Math.min(
                    Math.max(Math.ceil(after * 1000), 1_000),
                    1_800_000,
                )
                : 30_000;
            logger.warn("heygen video submit still unanswered", {
                status: sent?.status ?? 0,
            });
            return {
                kind: "RUNNING",
                state: {
                    stage: "submit",
                    data: { waitedMs: waitedMs + waitMs },
                },
                pollAfterMs: waitMs,
            };
        }
        if (sent.status < 200 || sent.status >= 300) {
            return {
                kind: "COMPLETED",
                httpStatus: sent.status,
                output: sent.body,
            };
        }
        const found = utils.json.optionalGet(sent.body, "$.data.video_id");
        if (typeof found !== "string" || found === "") {
            throw Object.assign(
                new Error("HeyGen video submit returned no video_id"),
                { retriable: false },
            );
        }
        // The whole next state: the job is named, no submit is waited for.
        return { kind: "RUNNING", state: { externalRunId: found } };
    }
    const videoId = data.lifecycle.state.externalRunId;
    if (videoId === undefined) {
        throw Object.assign(
            new Error("heygen video poll without externalRunId in state"),
            { retriable: false },
        );
    }
    const res = await utils.http({
        method: "GET",
        path: "/v3/models/videos/" + encodeURIComponent(videoId),
    });
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
        const after = Number(res.headers["retry-after"]);
        const pollAfterMs = Number.isFinite(after) && after > 0
            ? Math.min(Math.max(Math.ceil(after * 1000), 1_000), 120_000)
            : res.status === 429
            ? 30_000
            : undefined;
        logger.warn("heygen video read transient, polling on", {
            status: res.status,
            ...(pollAfterMs !== undefined ? { pollAfterMs } : {}),
        });
        return {
            kind: "RUNNING",
            ...(pollAfterMs !== undefined ? { pollAfterMs } : {}),
        };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const status = utils.json.optionalGet(res.body, "$.data.status");
    if (status === "failed" || status === "cancelled") {
        return {
            kind: "COMPLETED",
            httpStatus: 500,
            providerHttpStatus: res.status,
            output: utils.json.get(res.body, "$.data"),
        };
    }
    if (status !== "completed") return { kind: "RUNNING" };
    return { kind: "COMPLETED", httpStatus: 200, output: res.body };
};

/** Notes true of all three modes. */
export const VIDEO_NOTES = [
    "Generation takes about 20 seconds to 1.5 minutes for a short clip; " +
    "the run polls until it finishes.",
    "The completed run returns `video_url`, an MP4 with generated sound. " +
    "It is a signed link that expires: download it promptly.",
    "Media inputs must be public https:// URLs that serve the file " +
    "itself; redirects are not followed.",
    "A failed or cancelled generation costs nothing.",
];
