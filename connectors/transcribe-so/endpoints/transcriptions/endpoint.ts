import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTranscriptionsBody } from "./schema/inputs.ts";

/** POST /transcriptions — Transcribe Media URL */
export default defineEndpoint({
    meta: {
        displayName: "Transcribe Media URL",
        summary:
            "Turn a public media URL into a speaker-labelled, timestamped markdown transcript with chapters, plus optional SRT/VTT.",
        description: "Transcribe a public media URL (YouTube, Apple " +
            "Podcasts, SoundCloud, Vimeo, Twitch VOD, Loom, or a direct " +
            "mp3/mp4/m4a link) in one run. Returns " +
            "`transcript_markdown` (speaker labels, timestamps, a chapter " +
            "table of contents), a `chapters` array (title, summary, start/end " +
            "seconds), the detected `language`, `duration_seconds` and " +
            '`title`; add `formats: ["srt", "vtt"]` for subtitle ' +
            "files. `max_charge_usd` is required: a ceiling checked when " +
            "the job starts, at US$1 per audio hour, billed per started " +
            "minute ($0.016667 a minute); a job priced above it is " +
            "refused for free, and " +
            "transcribe-so#quotes prices the media first, also for free. " +
            "Suited for: meeting and " +
            "podcast notes, video summaries, subtitle generation, " +
            "searchable archives of spoken content.",
        categories: ["speech"],
        docsUrl: "https://transcribe.so/developers/docs",
        notes: [
            "The source type (youtube / platform_url / external_url) is " +
            "derived from the URL's host; pass the URL as you would paste " +
            "it. Spotify links (shows and episodes) are refused before " +
            "anything is charged with 400 reason spotify_unsupported; use " +
            "the episode's Apple Podcasts or YouTube link instead.",
            "Restricted, removed or gated YouTube videos are refused " +
            "before anything is charged with a 400 whose reason names the " +
            "cause (for example youtube_members_only or " +
            "youtube_age_restricted). Login-gated media on other hosts is " +
            "often refused the same way (reason login_required), and " +
            "otherwise detected only after the job starts, where it fails " +
            "(502 transcription_failed, hold released).",
        ],
    },
    request: { method: "POST", path: "/transcriptions" },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const $ = utils.json;
            // `?? null`: the ctx types the body as optional while JsonUtil
            // takes Json; the schema guarantees an object here, so null is
            // never actually read.
            const input = data.input.body ?? null;
            const url = $.str(input, "$.url");
            // source type by HOST (no `URL` in a closed term — string ops):
            // scheme off, first path segment, userinfo off, port off, www off
            const host = url.toLowerCase()
                .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
                .split("/")[0].split("?")[0].split("#")[0]
                .split("@").reverse()[0]
                .split(":")[0].replace(/^www\./, "");
            const isYoutube = ["youtube.com", "youtu.be"].some((d) =>
                host === d || host.endsWith("." + d)
            );
            const isPlatform = [
                "podcasts.apple.com",
                "open.spotify.com",
                "soundcloud.com",
                "vimeo.com",
                "twitch.tv",
                "loom.com",
            ].some((d) => host === d || host.endsWith("." + d));
            const source = isYoutube
                ? "youtube"
                : isPlatform
                ? "platform_url"
                : "external_url";
            const language = $.optionalStr(input, "$.language") ?? "auto";
            const maxChargeUsd = $.num(input, "$.max_charge_usd");
            // The DEFAULT RELAY with an explicit body: the connector input
            // is NOT the wire body (`formats` is ours, `source` is derived),
            // and `input.toRequest` cannot be used here because the
            // lifecycle only ever sees the POST-toRequest input — poll
            // needs `formats`, so the input stays whole and the wire body
            // is assembled at the one place that sends it. The
            // Idempotency-Key is the host-stable run id (24 h, body-hash
            // bound upstream), so a retried start converges on ONE job.
            // Compiled headers are spread first — `utils.request` merges
            // them anyway, `utils.http` would not; spelled out so the two
            // read the same.
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": String(data.run.runId).slice(0, 128),
                },
                body: {
                    source,
                    url,
                    language,
                    max_charge_usd: maxChargeUsd,
                },
            });
            if (
                res.status === 409 || res.status === 429 || res.status >= 500
            ) {
                // 409: the SAME Idempotency-Key's first request is still in
                // flight upstream (our API answers 409 not_ready with
                // Retry-After 1) — a job may exist and be charging, so this
                // must never settle as data with nothing polling it; the
                // retry replays the key and receives that job's 202.
                // 429 / 5xx (503 ProbeUnavailable included): no job exists
                // yet and the key makes the retry safe. All THROW
                // (retriable). The body is deliberately not in the message.
                throw new Error(
                    "transcribe.so create answered HTTP " + String(res.status),
                );
            }
            if (res.status === 402) {
                // 402 insufficient_funds / spend_cap_exceeded /
                // max_charge_exceeded: nothing was held. DATA, zero-billed,
                // with the vendor's `code` and `request_id` but a FIXED
                // message: the vendor's text can state the shared
                // account's balance and the amount it tried to hold.
                const code = $.optionalGet(res.body, "$.error.code");
                const requestId = $.optionalGet(
                    res.body,
                    "$.error.request_id",
                );
                const known = typeof code === "string"
                    ? code
                    : "payment_required";
                return {
                    kind: "COMPLETED",
                    httpStatus: 402,
                    output: {
                        error: {
                            code: known,
                            message: known === "max_charge_exceeded"
                                ? "This job costs more than max_charge_usd. Nothing was charged. Price it with transcribe-so#quotes and ask the user before raising the ceiling."
                                : "The connector's Transcribe so account cannot take this job right now. Nothing was charged.",
                            ...(typeof requestId === "string"
                                ? { request_id: requestId }
                                : {}),
                        },
                    },
                };
            }
            if (res.status < 200 || res.status >= 300) {
                // 400 invalid_request, 401: nothing was held. DATA,
                // zero-billed, the 400/401 envelope relayed so the caller
                // sees the vendor's own code and reason, minus any
                // `transcription_id` (the shared-key rule); a message that
                // names that id is replaced with a fixed one.
                const tid = $.optionalGet(res.body, "$.error.transcription_id");
                const msg = $.optionalGet(res.body, "$.error.message");
                const scrubbed = $.omit(res.body, ["transcription_id"]);
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: tid !== undefined && tid !== null &&
                            typeof msg === "string" &&
                            msg.includes(String(tid))
                        ? $.merge(scrubbed, {
                            error: {
                                message:
                                    "Transcribe so refused this request; see error.code and error.reason.",
                            },
                        })
                        : scrubbed,
                };
            }
            const id = $.optionalGet(res.body, "$.id");
            const externalRunId = typeof id === "number" && Number.isFinite(id)
                ? String(id)
                : typeof id === "string" && id !== ""
                ? id
                : undefined;
            if (externalRunId === undefined) {
                // a 2xx without a readable id: the vendor accepted a job we
                // cannot follow — ours/theirs (design D12)
                logger.warn(
                    "transcribe.so accepted the job without a readable id — synthesizing 502",
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "malformed_create_response",
                            message:
                                "Transcribe so accepted the job but returned no readable transcription id.",
                        },
                    },
                };
            }
            const status = $.optionalGet(res.body, "$.status");
            if (status === "quoted") {
                // priced but never started: the hold failed upstream and
                // waiting achieves nothing
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "hold_failed",
                            message:
                                "Transcribe so priced the job but never started it; nothing was charged.",
                        },
                    },
                };
            }
            logger.debug("transcribe.so job accepted", {
                status: typeof status === "string" ? status : null,
            });
            return {
                kind: "RUNNING",
                state: {
                    externalRunId,
                    ...(typeof status === "string" ? { stage: status } : {}),
                },
            };
        },
        poll: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                // corrupted thread state — deterministic, never retriable
                throw Object.assign(
                    new Error(
                        "transcribe-so poll without externalRunId in state",
                    ),
                    { retriable: false },
                );
            }
            // every read hangs off the compiled request url + the id
            const base = data.request.url + "/" + encodeURIComponent(id);
            const res = await utils.http({
                method: "GET",
                url: base + "/wait",
                queryParams: { timeout: "25", include: "chapters" },
            });
            if (res.status === 429) {
                // the STATUS READ was rate-limited (60/min/key), not the
                // job: honor Retry-After (seconds), clamped so a bad value
                // cannot stall the run; bounded by runMs.
                const after = Number(res.headers["retry-after"]);
                const pollAfterMs = Number.isFinite(after) && after > 0
                    ? Math.min(
                        Math.max(Math.ceil(after * 1000), 1_000),
                        120_000,
                    )
                    : 15_000;
                logger.warn("transcribe.so rate-limited the status read", {
                    pollAfterMs,
                });
                return { kind: "RUNNING", pollAfterMs };
            }
            if (res.status >= 500) {
                // OUR read failed while the job keeps running (and stays
                // charged) — never conclude from a flaky poll: THROW
                throw new Error(
                    "transcribe.so status read answered HTTP " +
                        String(res.status),
                );
            }
            if (res.status < 200 || res.status >= 300) {
                // 401 / 404 on our own row: terminal error-as-data. The
                // vendor's text can name the row id, so only the code and
                // request id ride, with a FIXED message.
                const code = $.optionalGet(res.body, "$.error.code");
                const requestId = $.optionalGet(
                    res.body,
                    "$.error.request_id",
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: {
                        error: {
                            code: typeof code === "string"
                                ? code
                                : "status_read_failed",
                            message:
                                "Transcribe so refused the status read for this job.",
                            ...(typeof requestId === "string"
                                ? { request_id: requestId }
                                : {}),
                        },
                    },
                };
            }
            const status = $.optionalGet(res.body, "$.status");
            const timedOut = $.optionalGet(res.body, "$._timed_out") === true;
            if (
                timedOut || status === "pending" || status === "queued" ||
                status === "processing"
            ) {
                // in flight. A long-poll that ran its 25 s returns straight
                // to the next one (default cadence); an EARLY return that
                // moved the row into processing waits 15 s first — the
                // next long-poll would otherwise start within 2 s of a
                // status change and hold for nothing.
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: id,
                        ...(typeof status === "string"
                            ? { stage: status }
                            : {}),
                    },
                    ...(status === "processing" && !timedOut
                        ? { pollAfterMs: 15_000 }
                        : {}),
                };
            }
            if (status === "quoted") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "hold_failed",
                            message:
                                "Transcribe so priced the job but never started it; nothing was charged.",
                        },
                    },
                };
            }
            if (status === "failed" || status === "cancelled") {
                // terminal vendor-side failure while the poll exchange
                // itself succeeded — ours/theirs (design D12). FIXED
                // strings: the row's `error` is internal text (it can name
                // infrastructure or the id) and never rides the output.
                logger.warn("transcribe.so job reached a terminal failure", {
                    status,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: status === "failed"
                            ? {
                                code: "transcription_failed",
                                message:
                                    "Transcribe so could not transcribe this media. The job's hold was released and nothing was charged.",
                            }
                            : {
                                code: "transcription_cancelled",
                                message:
                                    "The transcription was cancelled upstream before it completed.",
                            },
                    },
                };
            }
            if (status !== "completed") {
                // a status we do not know is still in flight, never a
                // success (the kling/minimax D7a posture); runMs bounds it
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: id,
                        ...(typeof status === "string"
                            ? { stage: status }
                            : {}),
                    },
                };
            }
            // completed → the artifacts. Markdown always (it already
            // carries chapters); SRT / VTT only when `formats` asked — the
            // input stays whole (no toRequest), so the flag is readable.
            // `?? null`: the ctx types the body as optional while JsonUtil
            // takes Json; the schema guarantees an object here.
            const formats = $.optionalGet(data.input.body ?? null, "$.formats");
            const wants = Array.isArray(formats) ? formats : ["markdown"];
            // ONE read at a time, in a fixed order (markdown, srt, vtt):
            // the reads share the key's 60/min budget with the long-polls,
            // and a fixed order keeps the recorded chain replayable (the
            // replay transport matches calls in order, and concurrent reads
            // reach it in whatever order their auth preambles settle).
            const md = await utils.http({
                method: "GET",
                url: base + "/transcript",
                queryParams: {
                    format: "md",
                    speaker_labels: "true",
                    timestamps: "true",
                },
            });
            const srt = wants.includes("srt")
                ? await utils.http({
                    method: "GET",
                    url: base + "/subtitles",
                    queryParams: { format: "srt" },
                })
                : undefined;
            const vtt = wants.includes("vtt")
                ? await utils.http({
                    method: "GET",
                    url: base + "/subtitles",
                    queryParams: { format: "vtt" },
                })
                : undefined;
            for (const read of [md, srt, vtt]) {
                if (read === undefined) continue;
                if (read.status === 429) {
                    const after = Number(read.headers["retry-after"]);
                    const pollAfterMs = Number.isFinite(after) && after > 0
                        ? Math.min(
                            Math.max(Math.ceil(after * 1000), 1_000),
                            120_000,
                        )
                        : 15_000;
                    logger.warn(
                        "transcribe.so rate-limited an artifact read",
                        { pollAfterMs },
                    );
                    return {
                        kind: "RUNNING",
                        state: { externalRunId: id, stage: "completed" },
                        pollAfterMs,
                    };
                }
                if (read.status >= 500) {
                    throw new Error(
                        "transcribe.so artifact read answered HTTP " +
                            String(read.status),
                    );
                }
                if (read.status === 409) {
                    // not_ready: only `transcription_processing` is worth
                    // another tick (the row flipped to completed a moment
                    // before its artifact landed); artifact_missing /
                    // transcription_failed / transcription_cancelled /
                    // not_started never resolve by waiting. The vendor's
                    // 409 text names the id — never copied.
                    const reason = $.optionalGet(read.body, "$.error.reason");
                    if (reason === "transcription_processing") {
                        return {
                            kind: "RUNNING",
                            state: { externalRunId: id, stage: "completed" },
                            pollAfterMs: 2_000,
                        };
                    }
                    logger.warn(
                        "transcribe.so artifact is not available for a completed job",
                        { reason: typeof reason === "string" ? reason : null },
                    );
                    return {
                        kind: "COMPLETED",
                        httpStatus: 502,
                        providerHttpStatus: read.status,
                        output: {
                            error: {
                                code: typeof reason === "string" &&
                                        reason !== ""
                                    ? reason
                                    : "artifact_unavailable",
                                message:
                                    "The transcription completed but its transcript artifact is not available.",
                            },
                        },
                    };
                }
                if (read.status < 200 || read.status >= 300) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 502,
                        providerHttpStatus: read.status,
                        output: {
                            error: {
                                code: "artifact_read_failed",
                                message: "Transcribe so answered HTTP " +
                                    String(read.status) +
                                    " while reading a finished transcript.",
                            },
                        },
                    };
                }
                // an EMPTY string is a legitimate artifact (silent or
                // music-only media has no cues); the transport decodes an
                // empty body to null, so null is accepted too and only a
                // non-text body is malformed
                if (read.body !== null && typeof read.body !== "string") {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 502,
                        providerHttpStatus: read.status,
                        output: {
                            error: {
                                code: "malformed_artifact",
                                message:
                                    "Transcribe so returned a transcript artifact that is not text.",
                            },
                        },
                    };
                }
            }
            // chapters: title/summary/timing only. `id` and `chapter_index`
            // are dropped, and so is `url` — for a direct-media source it
            // is the transcribe.so dashboard deep-link, which carries the
            // transcription id (the shared-key rule at the top of this file).
            const chaptersRaw = $.optionalGet(res.body, "$.chapters");
            const chapters = [];
            if (Array.isArray(chaptersRaw)) {
                for (const c of chaptersRaw) {
                    if (
                        c === null || typeof c !== "object" || Array.isArray(c)
                    ) {
                        continue;
                    }
                    chapters.push({
                        title: c.title ?? null,
                        summary: c.summary ?? null,
                        start_seconds: c.start_seconds ?? null,
                        end_seconds: c.end_seconds ?? null,
                    });
                }
            }
            // `duration_seconds` is what usage.evidence bills from; the
            // row's `charge_usd` is NOT returned (see the BILLING note at
            // the top). `language` is the DETECTED language when the row
            // has one — the requested value is usually the literal "auto".
            // Built through `merge` so the literal is typed as Json where it
            // is written (the poll's several return literals would otherwise
            // unify into one shape with phantom `error?: undefined` keys).
            const output = $.merge({}, {
                status: "completed",
                language: $.optionalGet(res.body, "$.detected_language") ??
                    $.optionalGet(res.body, "$.language") ?? null,
                duration_seconds:
                    $.optionalGet(res.body, "$.duration_seconds") ??
                        null,
                title: $.optionalGet(res.body, "$.title") ?? null,
                transcript_markdown: md.body,
                ...(srt !== undefined ? { srt: srt.body ?? "" } : {}),
                ...(vtt !== undefined ? { vtt: vtt.body ?? "" } : {}),
                chapters,
            });
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                providerHttpStatus: res.status,
                output,
                state: { externalRunId: id, stage: "completed" },
            };
        },
        // no stop — transcribe.so exposes no cancel for a started job
    },
    input: {
        schema: {
            // PRIMARY limiting knob REQUIRED at the binding (D25): the
            // estimate is deduced from the caller's own ceiling, never a
            // constant. Behavior knobs take their vendor defaults here so
            // the lifecycle reads one typed shape: language "auto", formats
            // ["markdown"].
            body: zTranscriptionsBody.required({ max_charge_usd: true })
                .extend({
                    language: zTranscriptionsBody.shape.language.unwrap()
                        .default("auto"),
                    formats: zTranscriptionsBody.shape.formats.unwrap()
                        .default(["markdown"]),
                }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.MINUTE,
            label: "audio minutes",
            description: "billed audio minutes, whole minutes up " +
                "(US$1 per hour pay-as-you-go retail)",
            consumes: { credit: "default", amount: 0.016667 },
        },
        /** The hold is the ceiling the caller authorized, in the minutes
         *  the server could charge under it. The 1e-9 nudge keeps an
         *  exact multiple (0.033334 = 2 minutes) from ceiling to 3 on a
         *  floating-point hair. */
        estimate: ({ data }) => ({
            counts: {
                MINUTE: Math.ceil(
                    data.input.body.max_charge_usd / 0.016667 - 1e-9,
                ),
            },
        }),
        /** Whole minutes up off the completed row (the vendor's own
         *  per-started-minute rounding), CLAMPED to the minutes the
         *  estimate held (design D12): the fold (minutes × 0.016667) IS
         *  the bill (no consolidate), and it never exceeds the hold. A
         *  completed job without a duration settles zero with a warning. */
        evidence: ({ data, utils, logger }) => {
            const seconds = utils.json.optionalGet(
                data.output,
                "$.duration_seconds",
            );
            if (
                typeof seconds !== "number" || !Number.isFinite(seconds) ||
                seconds <= 0
            ) {
                logger.warn(
                    "transcribe.so completed without a duration — zero on the derived fold",
                );
                return { counts: {} };
            }
            const held = Math.ceil(
                data.input.body.max_charge_usd / 0.016667 - 1e-9,
            );
            const minutes = Math.ceil(seconds / 60);
            if (minutes > held) {
                logger.warn(
                    "transcribe.so true-up beyond the hold — settling the held minutes",
                    { minutes, held },
                );
            }
            return { counts: { MINUTE: Math.min(minutes, held) } };
        },
    },
});
