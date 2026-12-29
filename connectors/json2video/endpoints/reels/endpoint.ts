import { z } from "zod";
import {
    defineEndpoint,
    type HookLogger,
    type LifecycleOutcome,
    type LifecycleStartData,
    type LifecycleTickData,
    type LifecycleUtils,
    UsageModelKind,
} from "@shared/core";
import { zReelsBody } from "./schema/inputs.ts";

/**
 * SUBMIT `POST /v2/reels`. The validated body goes out with
 * `type: "photo"` (the only type offered; set here rather than as a schema
 * default, which a union body would not apply) and `client_request_id`
 * derived from the run id: JSON2Video answers the same id
 * within 24 hours with the same reel and charges nothing again, so a
 * submit that got no answer (lost in transit, 408, 429 without a code,
 * 5xx) is sent again under the same id on the next tick instead of ending
 * the run while a reel may be running. Any other answer ends the run as
 * data. `client_request_id` holds up to 64 characters.
 */
export const submitReel = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    // A run id of up to 64 characters is the key as it is; a longer one is
    // its first 47 characters, "-", and two FNV-1a hashes of the whole id,
    // so two long ids with the same start never share a key.
    const runId = data.run.runId;
    let key = runId;
    if (runId.length > 64) {
        let a = 0x811c9dc5;
        let b = 0x050c5d1f;
        for (let i = 0; i < runId.length; i++) {
            a = Math.imul(a ^ runId.charCodeAt(i), 0x01000193) >>> 0;
            b = Math.imul(b ^ runId.charCodeAt(i), 0x01000193) >>> 0;
        }
        key = runId.slice(0, 47) + "-" +
            a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
    }
    const body = Object.assign({}, data.input.body, {
        type: "photo",
        client_request_id: key,
    });
    const res = await utils.request({ body }).catch((error) => {
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (
        res === undefined || res.status === 408 || res.status >= 500 ||
        (res.status === 429 &&
            utils.json.optionalGet(res.body, "$.code") === undefined)
    ) {
        logger.warn("json2video reel submit unanswered", {
            status: res?.status ?? 0,
        });
        return {
            kind: "RUNNING",
            state: { stage: "submit" },
            pollAfterMs: 15_000,
        };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const reelId = utils.json.optionalGet(res.body, "$.reel.id");
    if (typeof reelId !== "string" || reelId === "") {
        throw Object.assign(
            new Error("JSON2Video reel submit returned no reel id"),
            { retriable: false },
        );
    }
    return { kind: "RUNNING", state: { externalRunId: reelId } };
};

/**
 * POLL `GET /v2/reels/{id}`.
 *   - `done` settles 200 with the reel.
 *   - `error` settles a synthesized 500 with the reel (its credits were
 *     given back), which the engine zero-bills. So does `waiting`: a reel
 *     made in one go never stops to wait, so one that does is not going
 *     to finish on its own.
 *   - `running` and any status not listed keep polling, as do a 408, 429
 *     or 5xx on the read.
 *   - While the submit is unanswered (`stage: "submit"`) the tick sends
 *     it again under the same `client_request_id`.
 * No stop: a reel cannot be cancelled once started.
 */
export const pollReel = async (
    { data, utils, logger }: {
        data: LifecycleTickData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    if (data.lifecycle.state.stage === "submit") {
        // The same key as the first submit (see submitReel).
        const runId = data.run.runId;
        let key = runId;
        if (runId.length > 64) {
            let a = 0x811c9dc5;
            let b = 0x050c5d1f;
            for (let i = 0; i < runId.length; i++) {
                a = Math.imul(a ^ runId.charCodeAt(i), 0x01000193) >>> 0;
                b = Math.imul(b ^ runId.charCodeAt(i), 0x01000193) >>> 0;
            }
            key = runId.slice(0, 47) + "-" +
                a.toString(16).padStart(8, "0") +
                b.toString(16).padStart(8, "0");
        }
        const body = Object.assign({}, data.input.body, {
            type: "photo",
            client_request_id: key,
        });
        const sent = await utils.request({ body }).catch((error) => {
            if (error?.retriable === true) return undefined;
            throw error;
        });
        if (
            sent === undefined || sent.status === 408 || sent.status >= 500 ||
            (sent.status === 429 &&
                utils.json.optionalGet(sent.body, "$.code") === undefined)
        ) {
            logger.warn("json2video reel submit still unanswered", {
                status: sent?.status ?? 0,
            });
            return { kind: "RUNNING", pollAfterMs: 15_000 };
        }
        if (sent.status < 200 || sent.status >= 300) {
            return {
                kind: "COMPLETED",
                httpStatus: sent.status,
                output: sent.body,
            };
        }
        const found = utils.json.optionalGet(sent.body, "$.reel.id");
        if (typeof found !== "string" || found === "") {
            throw Object.assign(
                new Error("JSON2Video reel submit returned no reel id"),
                { retriable: false },
            );
        }
        return { kind: "RUNNING", state: { externalRunId: found } };
    }
    const reelId = data.lifecycle.state.externalRunId;
    if (reelId === undefined) {
        throw Object.assign(
            new Error("json2video reel poll without externalRunId in state"),
            { retriable: false },
        );
    }
    const res = await utils.http({
        method: "GET",
        path: "/v2/reels/" + encodeURIComponent(reelId),
    });
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
        logger.warn("json2video reel read transient, polling on", {
            status: res.status,
        });
        return { kind: "RUNNING" };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const status = utils.json.optionalGet(res.body, "$.reel.status");
    if (status === "error" || status === "waiting") {
        return {
            kind: "COMPLETED",
            httpStatus: 500,
            providerHttpStatus: res.status,
            output: utils.json.get(res.body, "$.reel"),
        };
    }
    if (status !== "done") return { kind: "RUNNING" };
    return { kind: "COMPLETED", httpStatus: 200, output: res.body };
};

/** POST /v2/reels (photo) — a finished narrated reel */
export default defineEndpoint({
    meta: {
        displayName: "Reels",
        summary: "A finished narrated short video (15-90 s) from an idea " +
            "or your script: pictures, voice-over, music and subtitles.",
        description: "Make a complete short video in one call. Give an " +
            "idea (JSON2Video writes the script) or your own script (said " +
            "word for word), and get back an edited MP4: scenes with " +
            "moving pictures (stock photos, illustrations drawn in one " +
            "style, or your own photos), an AI voice-over in 30+ " +
            "languages, music, animated subtitles and an opening title. " +
            "Vertical (TikTok, Reels, Shorts), horizontal or square, 15 to " +
            "90 seconds. Ready in about a minute and a half. Flat price " +
            "per video, whatever its length. Use Render instead to lay out " +
            "every scene and element yourself, or to edit clips from a " +
            "video-generation model into one video.",
        docsUrl:
            "https://json2video.com/docs/v2/reference/api-endpoints/reels-create",
        categories: ["video-generation"],
        notes: [
            "Send exactly one of idea or script.",
            "100 JSON2Video credits per reel, charged once the pictures " +
            "start; a reel that fails is not charged.",
            "The finished run returns the reel: `video.url` plays in a " +
            "browser and `video.download_url` saves the MP4. Both are " +
            "signed for one hour: download promptly.",
            "Stock photos and the realistic style never show real people; " +
            "illustrations can. `warnings` says when it happened.",
            "Topics the image model refuses (real people in some styles, " +
            "copyrighted characters) end with error content_refused.",
        ],
    },
    endpoint: "/v2/reels",
    request: { method: "POST", path: "/v2/reels" },
    input: {
        schema: {
            // Exactly one of idea or script: one arm per narration source,
            // each without the other field.
            body: z.union([
                zReelsBody.required({ idea: true }).omit({ script: true }),
                zReelsBody.required({ script: true }).omit({ idea: true }),
            ]),
            queryParams: z.strictObject({}),
        },
    },
    // A photo reel takes about 1.5 minutes; at busy times a step waits
    // its turn.
    timeouts: { requestMs: 30_000, runMs: 900_000, pollMs: 10_000 },
    lifecycle: { start: submitReel, poll: pollReel },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "photo reel",
            consumes: { credit: "default", amount: 100 },
        },
        /** The vendor's own meter (design D27): the reel says what it
         *  charged and gave back. Omitted when absent, so the flat rate
         *  settles. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalGet(
                data.output,
                "$.reel.credits.charged",
            );
            const refunded = utils.json.optionalGet(
                data.output,
                "$.reel.credits.refunded",
            );
            return {
                credits: {
                    ...(typeof charged === "number"
                        ? {
                            default: charged -
                                (typeof refunded === "number" ? refunded : 0),
                        }
                        : {}),
                },
            };
        },
    },
    output: {
        /** Callers get the reel, not the `{success, reel}` envelope. */
        fromResponse: ({ data, utils }) => {
            const reel = utils.json.optionalGet(data.output, "$.reel");
            return reel !== undefined && reel !== null ? reel : data.output;
        },
    },
});
