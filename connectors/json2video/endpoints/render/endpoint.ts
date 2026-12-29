import { z } from "zod";
import {
    defineEndpoint,
    type HookLogger,
    type Json,
    type LifecycleOutcome,
    type LifecycleStartData,
    type LifecycleTickData,
    type LifecycleUtils,
    Unit,
    UsageModelKind,
} from "@shared/core";
import { zRenderBody } from "./schema/inputs.ts";

/**
 * SUBMIT `POST /v2/movies`. JSON2Video's answer names the project.
 *
 * `POST /v2/movies` HAS NO IDEMPOTENCY KEY: every call creates a project.
 * So a submit that got no answer is NOT sent again (a second render would
 * be a second charge): the run ends as a synthesized 502, which the
 * engine zero-bills. The render may still have run on the account; that
 * is the operator's cost, never the caller's.
 *
 * THE OPERATOR'S SAVED KEYS STAY OUT OF REACH. A voice element with no
 * `connection` uses the account's starred third-party key (ElevenLabs,
 * Azure), and any element can name one of the account's saved
 * connections. Either would bill the operator's own vendor accounts,
 * outside `consumed_credits`. So every voice element, and every element
 * that names a connection, goes out with `connection: "none"`
 * (JSON2Video's own key, metered in credits). `save-to-media` is dropped
 * too: it would fill the operator's media library. The same goes for
 * `preload` items (movie and scene level), which can generate or save
 * assets as well. An element whose `type` is a placeholder is treated as
 * a voice, since it may resolve to one after this point.
 *
 * A 401 on submit is always about the operator's account (its key, its
 * render quota, its plan resolution), never the caller's input: it ends
 * as `code: "account_refused"`, which the provider's `fromError` turns
 * into the neutral `provider_unavailable`. Matching on the status here
 * keeps plan wording out of the phrase list, where a 400 that echoes a
 * caller's text could trip it.
 */
export const submitMovie = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const body = JSON.parse(JSON.stringify(data.input.body ?? {}));
    const lists = [body.elements, body.preload];
    if (Array.isArray(body.scenes)) {
        for (const scene of body.scenes) {
            if (scene !== null && typeof scene === "object") {
                lists.push(scene.elements, scene.preload);
            }
        }
    }
    for (const list of lists) {
        if (!Array.isArray(list)) continue;
        for (const element of list) {
            if (element === null || typeof element !== "object") continue;
            // A type that is not a plain word ("{{kind}}") may resolve to
            // voice after this point, so it is treated as one.
            const type = element.type;
            const plainType = typeof type === "string" && !type.includes("{");
            if (type === "voice" || !plainType || "connection" in element) {
                element.connection = "none";
            }
            delete element["save-to-media"];
        }
    }
    const res = await utils.request({ body }).catch((error) => {
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (res === undefined) {
        logger.warn("json2video movie submit unanswered, not resent", {});
        return {
            kind: "COMPLETED",
            httpStatus: 502,
            output: {
                success: false,
                message: "JSON2Video did not answer the render request.",
            },
        };
    }
    if (res.status === 401) {
        return {
            kind: "COMPLETED",
            httpStatus: 401,
            output: { success: false, code: "account_refused" },
        };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const project = utils.json.optionalGet(res.body, "$.project");
    if (typeof project !== "string" || project === "") {
        throw Object.assign(
            new Error("JSON2Video movie submit returned no project"),
            { retriable: false },
        );
    }
    return { kind: "RUNNING", state: { externalRunId: project } };
};

/**
 * POLL `GET /v2/movies?project={id}&format=simple`.
 *   - `done` settles 200 with the movie.
 *   - `error` settles a synthesized 500 with the movie, which the engine
 *     zero-bills (JSON2Video does not charge a failed render).
 *   - `pending`, `running` and any status not listed keep polling, as do
 *     a 408, 429 or 5xx on the read. JSON2Video's docs call a render
 *     still running after 15 minutes a timeout; the run's own 35-minute
 *     budget covers a 30-minute movie.
 * No stop: a render cannot be cancelled.
 */
export const pollMovie = async (
    { data, utils, logger }: {
        data: LifecycleTickData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const project = data.lifecycle.state.externalRunId;
    if (project === undefined) {
        throw Object.assign(
            new Error("json2video movie poll without externalRunId in state"),
            { retriable: false },
        );
    }
    const res = await utils.http({
        method: "GET",
        path: "/v2/movies",
        queryParams: { project, format: "simple" },
    });
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
        logger.warn("json2video movie read transient, polling on", {
            status: res.status,
        });
        return { kind: "RUNNING" };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const status = utils.json.optionalGet(res.body, "$.movie.status");
    if (status === "error") {
        return {
            kind: "COMPLETED",
            httpStatus: 500,
            providerHttpStatus: res.status,
            output: utils.json.get(res.body, "$.movie"),
        };
    }
    if (status !== "done") return { kind: "RUNNING" };
    return { kind: "COMPLETED", httpStatus: 200, output: res.body };
};

/** POST /v2/movies — render a video from a JSON description */
export default defineEndpoint({
    meta: {
        displayName: "Render",
        summary: "Render an MP4 from a JSON description of scenes and " +
            "elements: text, images, clips, audio, voice-over, subtitles.",
        description: "Full control over the edit. Describe the video as " +
            "JSON (scenes in order, each with its elements: text with " +
            "animated styles, images, video clips, audio, AI voice-over in " +
            "the voice element, auto-generated subtitles, HTML) and get " +
            "back a rendered MP4 up to 4K and 30 minutes long. Elements " +
            "take any public media URL, so clips made with a " +
            "video-generation model can be cut together here with titles, " +
            "music and narration. Billed per second of output at any " +
            "resolution. Use Reels instead for a finished narrated video " +
            "from just an idea or a script.",
        docsUrl: "https://json2video.com/docs/v2/reference/json-syntax/movie",
        categories: ["video-generation"],
        notes: [
            "1 JSON2Video credit per second of output, at any resolution. " +
            "Elements that generate AI images or video draw their own " +
            "credits on top; the run settles on what JSON2Video reports " +
            "it charged.",
            "The estimate is the sum of the scenes' durations when every " +
            "scene states one and none iterates; otherwise it holds the " +
            "30-minute ceiling. State each scene's duration for an exact " +
            "estimate.",
            "The finished run returns the movie: `url` is the MP4, " +
            "`thumbnail` a frame, `duration` its length in seconds.",
            "Rendered files are deleted after 7 days: download them.",
            "A movie JSON that does not validate is a 400 and costs " +
            "nothing; a render that fails costs nothing.",
            "Saved templates and delivery destinations (exports) are not " +
            "available: the run returns the MP4 link.",
        ],
    },
    endpoint: "/v2/movies",
    request: { method: "POST", path: "/v2/movies" },
    input: {
        schema: {
            body: zRenderBody,
            queryParams: z.strictObject({}),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 2_100_000, pollMs: 10_000 },
    lifecycle: { start: submitMovie, poll: pollMovie },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            label: "seconds",
            description: "seconds of rendered output",
            consumes: { credit: "default", amount: 1 },
        },
        /** Scene durations are the promise when every scene states one
         *  and none repeats; anything sized by its content (-1, absent,
         *  iterate, no scenes) holds the paid-plan ceiling of 30 minutes. */
        estimate: (
            { data }: {
                data: {
                    input: {
                        body: {
                            scenes?: {
                                duration?: number;
                                iterate?: string;
                            }[];
                        };
                    };
                };
            },
        ): { counts: Record<string, number> } => {
            const scenes = data.input.body.scenes ?? [];
            const known = scenes.length > 0 &&
                scenes.every((s) =>
                    typeof s.duration === "number" && s.duration > 0 &&
                    s.iterate === undefined
                );
            const seconds = known
                ? scenes.reduce((sum, s) => sum + (s.duration ?? 0), 0)
                : 1800;
            return { counts: { SECOND: Math.ceil(seconds) } };
        },
        /** The rendered duration, rounded as JSON2Video bills it (to a
         *  tenth, then up to the second). */
        evidence: (
            { data, utils }: {
                data: { output: Json };
                utils: {
                    json: {
                        optionalGet(
                            value: Json,
                            path: string,
                        ): Json | undefined;
                    };
                };
            },
        ): { counts: Record<string, number> } => {
            const duration = utils.json.optionalGet(
                data.output,
                "$.movie.duration",
            );
            return {
                counts: {
                    SECOND: typeof duration === "number" && duration > 0
                        ? Math.ceil(Math.round(duration * 10) / 10)
                        : 0,
                },
            };
        },
        /** The vendor's own meter (design D27): `consumed_credits` lists
         *  every charge of the movie (rendering and any AI generation).
         *  Omitted when absent, so the derived fold settles. */
        consolidate: ({ data, utils }) => {
            const lines = utils.json.optionalGet(
                data.output,
                "$.movie.consumed_credits",
            );
            const counted = Array.isArray(lines) && lines.length > 0;
            const total = counted
                ? lines.reduce(
                    (sum: number, line) =>
                        sum +
                        (line !== null && typeof line === "object" &&
                                !Array.isArray(line) &&
                                typeof line.credits === "number"
                            ? line.credits
                            : 0),
                    0,
                )
                : 0;
            return { credits: { ...(counted ? { default: total } : {}) } };
        },
    },
    output: {
        /** Callers get the movie, not the `{success, movie}` envelope. */
        fromResponse: ({ data, utils }) => {
            const movie = utils.json.optionalGet(data.output, "$.movie");
            return movie !== undefined && movie !== null ? movie : data.output;
        },
    },
});
