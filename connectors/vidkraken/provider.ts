import { defineProvider, presets } from "@shared/core";

/**
 * Vid Kraken (vidkraken.com) — YouTube download API. One endpoint,
 * `POST /api/v2/download`, async: submit returns a `jobId`, the job is
 * polled on `GET /api/v2/download/{jobId}` until COMPLETED (a CDN
 * `downloadUrl`) or FAILED (an `errorCode`). Bearer auth.
 *
 *   - start: POST the download with `Idempotency-Key: monid-<runId>` — Vid
 *     Kraken replays the original job for a repeated key (24 h), so a
 *     host-side retry of the start tick cannot queue (or bill) a second
 *     download. A non-2xx is DATA (COMPLETED, zero-billed by the engine) —
 *     except 409 IDEMPOTENCY_CONFLICT (the first attempt is still being
 *     accepted), which throws retriable so the next tick replays it. A 2xx
 *     without `jobId` is a contract violation (deterministic throw).
 *   - poll: a non-2xx on OUR GET throws (retriable, the kling D7 posture):
 *     the job is very likely still running. FAILED settles a synthesized
 *     422 (502 for the transient NETWORK_ERROR or an unknown code),
 *     COMPLETED without a `downloadUrl` a synthesized 502 — both
 *     zero-billed. IN_QUEUE / IN_PROGRESS / anything unknown stays RUNNING.
 *   - no stop: the API has no cancel.
 *
 * BILLING: Vid Kraken prices bandwidth in US dollars — $2 per GB, i.e.
 * $0.002 per MB, 20 MB minimum per download — so the pool is dollars. The
 * terminal poll carries `billedBandwidthMb` (whole MB, minimum applied),
 * which the endpoint's evidence reads; the derived fold IS the bill. No
 * `usage.consolidate`.
 *
 * Rate source: Vid Kraken's marketplace rate ($2/GB, the same rate as its
 * Apify Store listing, https://apify.com/vidkraken/youtube-video-audio-downloader-reliable), confirmed by the vendor
 * (the author of this connector) on 2026-12-08. 20 MB minimum per
 * https://vidkraken.com/openapi.yaml (`billedBandwidthMb`), checked the same day.
 */
export default defineProvider({
    name: "vidkraken",
    meta: {
        displayName: "Vid Kraken",
        summary:
            "Download YouTube videos (360p-1080p MP4), audio tracks or trimmed clips as a direct file link.",
        description: "Download a YouTube video, its audio track, or a " +
            "trimmed clip, and get back a direct CDN link to the file. " +
            "Video in 360p, 480p, 720p or 1080p MP4; audio as the original " +
            "stream (M4A/WebM), AAC or 320 kbps MP3; a dubbed audio track " +
            "by language. Billed per MB actually delivered.",
        homepageUrl: "https://vidkraken.com",
        docsUrl: "https://vidkraken.com/docs",
        categories: ["youtube"],
        notes: [
            "Downloads are asynchronous: short videos finish in seconds, " +
            "long ones in minutes — poll the run rather than blocking on it.",
            "Billed per MB of the delivered file ($0.002/MB, $2/GB) with a " +
            "20 MB minimum per download. Rejected requests and failed " +
            "downloads cost nothing.",
            "At most 100 downloads may be queued or in progress at once on " +
            "the account; beyond that the submit answers 429 " +
            "TOO_MANY_PENDING (not charged) — retry after some finish.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://vidkraken.com/api/v2" },
    // 30 s per HTTP call, 30 min per run (a long 1080p video takes
    // minutes), poll every 5 s (most jobs finish in seconds).
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 5_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const res = await utils.request({
                headers: {
                    ...(data.request.headers ?? {}),
                    "Idempotency-Key": "monid-" + data.run.runId,
                },
            });
            if (res.status === 409) {
                // the same Idempotency-Key is still being accepted upstream —
                // the next tick replays the original job
                throw new Error("Vid Kraken submit still in progress (409)");
            }
            if (res.status < 200 || res.status >= 300) {
                // 400 / 401 / 403 / 404 / 429 / 5xx: no job, nothing billed
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const jobId = utils.json.optionalGet(res.body, "$.jobId");
            if (typeof jobId !== "string" || jobId === "") {
                throw Object.assign(
                    new Error("Vid Kraken submit returned no jobId"),
                    { retriable: false },
                );
            }
            logger.debug("vidkraken download submitted", { jobId });
            return {
                kind: "RUNNING",
                state: { externalRunId: jobId, stage: "IN_QUEUE" },
            };
        },
        poll: async ({ data, utils, logger }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                throw Object.assign(
                    new Error("vidkraken poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                url: data.request.url + "/" + encodeURIComponent(jobId),
            });
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "Vid Kraken job status returned " + String(res.status),
                );
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (status === "FAILED") {
                const code = utils.json.optionalGet(res.body, "$.errorCode");
                logger.warn("vidkraken download failed", {
                    jobId,
                    code: code ?? null,
                });
                return {
                    kind: "COMPLETED",
                    // OURS synthesized (the JOB failed) / THEIRS was a 200
                    httpStatus: typeof code !== "string" ||
                            code === "NETWORK_ERROR"
                        ? 502
                        : 422,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            if (status !== "COMPLETED") {
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: jobId,
                        ...(typeof status === "string"
                            ? { stage: status }
                            : {}),
                    },
                };
            }
            const url = utils.json.optionalGet(res.body, "$.downloadUrl");
            if (typeof url !== "string" || url === "") {
                logger.warn("vidkraken job completed without a downloadUrl", {
                    jobId,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                providerHttpStatus: res.status,
                output: res.body,
            };
        },
    },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
