import type {
    HookLogger,
    LifecycleOutcome,
    LifecycleStartData,
    LifecycleTickData,
    LifecycleUtils,
} from "@shared/core";

/**
 * The JOB lifecycle the five analysis endpoints share (audience overlap,
 * email lookup, reach estimate, purchase intent, brand collaborations).
 * Leewou runs them all on one job contract, so the submit and the poll are
 * authored once here and intern one fnTable entry each (the heygen
 * `video.ts` / saperly `call-lifecycle.ts` pattern).
 *
 * THE CONTRACT (https://api.leewou.com/docs, "Jobs"). A job POST answers
 * `200` with the finished job, or `202` with the job (`status:
 * "processing"`, `credits_charged: null`), a `Location` and `Retry-After`
 * seconds; a job that fails before the POST answers returns the error
 * envelope with its own status (e.g. `422 not_enough_creators`).
 * `GET /v1/jobs/{id}` reads the same job object until it is `completed` or
 * `failed`.
 *
 * THE SUBMIT RETURNS AT ONCE. By default the POST holds the connection up
 * to 30 seconds waiting for the result. The submit sends `Prefer:
 * respond-async` so it answers in well under a second, and the run polls.
 * That keeps the idempotent retry below sound: Leewou answers `409
 * conflict` to a repeated key whose first request is still running, which
 * a 30-second hold would make likely on a retried start. When it does
 * happen, the submit hands the retry back to the host (see the submit).
 *
 * EVERY SUBMIT CARRIES `Idempotency-Key: {runId}:submit` (the orbit
 * pattern, design D34): a retried start replays the job the first attempt
 * created instead of starting and paying for a second one. Leewou keeps a
 * key for 24 hours; the run id changes only when the run does.
 *
 * THE RECEIPT. A finished job carries `credits_charged`, what Leewou
 * charged for it: the published price, or 0 when the job found nothing
 * billable or failed. It is read from the BODY, not the
 * `X-Credits-Charged` header, because an idempotent replay answers
 * `X-Credits-Charged: 0` while the body still states the job's own charge.
 * Both phases put it in the provider's state field (`creditsCharged`);
 * the provider's evidence and consolidate read it from there, and
 * consolidate plucks it out of the output.
 *
 * A REUSED JOB. The same request from the same workspace within Leewou's
 * reuse window (24 hours; 30 minutes for brand searches) is answered with
 * the earlier job, flagged `X-Reused-Job: true`, and costs nothing. A
 * reused job that has finished already says `credits_charged: 0`. One
 * still running is polled like any other, but `GET /v1/jobs/{id}` states
 * the charge of the request that started it, so the submit records this
 * request's 0 in state (with `reused`) and the poll keeps it. KNOWN GAP:
 * an idempotent replay doesn't repeat `X-Reused-Job`. A retried start
 * whose first answer was a reused job still running therefore settles
 * that job's own charge. It needs both a retried start and a reuse, and
 * closing it is on Leewou's side (the replay carrying the header).
 *
 * NO STATE SCHEMA ON THE JOB ENDPOINTS: they inherit the provider's
 * (`lifecycle.state` resolves endpoint ?? provider), and these fns are
 * typed against the untyped core ctx so one fn value serves all five
 * endpoints (the saperly `call-lifecycle.ts` posture).
 *
 * A JOB THAT FAILS while being polled answers `200` with `status:
 * "failed"` and `error: {code, message, details}`. It settles as a
 * synthesized error (ours/theirs, design D12) carrying the HTTP status
 * Leewou gives that code when the POST answers it (its "Errors" table), in
 * Leewou's own error envelope, so one `fromError` reads both. The engine
 * zero-bills it, which is also what Leewou charged (0).
 */

/**
 * SUBMIT: one POST, answered at once, under the run's idempotency key.
 *   - `409 conflict` WITH `Retry-After` is Leewou's "a request with this
 *     Idempotency-Key is still running": the first attempt of this same
 *     start, still being accepted, may already have created a job that
 *     will be charged. The submit throws an ordinary (retriable) error, so
 *     the host retries the start under the same key and Leewou replays the
 *     first attempt's answer. A `409 conflict` without `Retry-After` (the
 *     key reused with a different body) is Leewou's answer and ends the
 *     run as data, like any other non-2xx.
 *   - A job that comes back finished with `X-Reused-Job: true` settles 0,
 *     whatever its body says, the same rule as a reused job still running.
 */
export const submitJob = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const res = await utils.request({
        headers: {
            ...data.request.headers,
            "Idempotency-Key": data.run.runId + ":submit",
            Prefer: "respond-async",
        },
    });
    if (res.status === 409 && res.headers["retry-after"] !== undefined) {
        logger.warn("leewou job submit still running under this key", {
            status: res.status,
        });
        throw new Error(
            "leewou job submit: an earlier attempt under this " +
                "Idempotency-Key is still running",
        );
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const jobId = utils.json.optionalStr(res.body, "$.id");
    if (jobId === undefined) {
        // A keyed retry would replay this same answer.
        throw Object.assign(
            new Error("leewou job submit returned no job id"),
            { retriable: false },
        );
    }
    const reused = res.headers["x-reused-job"] === "true";
    if (utils.json.optionalStr(res.body, "$.status") === "completed") {
        const charged = reused
            ? 0
            : utils.json.optionalGet(res.body, "$.credits_charged");
        return {
            kind: "COMPLETED",
            httpStatus: res.status,
            output: res.body,
            state: {
                externalRunId: jobId,
                ...(typeof charged === "number"
                    ? { data: { creditsCharged: charged } }
                    : {}),
            },
        };
    }
    // Still processing. Leewou says when to look again, in seconds.
    const after = Number(res.headers["retry-after"]);
    return {
        kind: "RUNNING",
        state: {
            externalRunId: jobId,
            ...(reused ? { data: { creditsCharged: 0, reused: true } } : {}),
        },
        ...(Number.isFinite(after) && after > 0
            ? { pollAfterMs: Math.min(Math.max(after * 1000, 1_000), 60_000) }
            : {}),
    };
};

/**
 * POLL `GET /v1/jobs/{id}`.
 *   - `completed` settles 200 with the job and its receipt (0 for a
 *     reused job, whatever the job says).
 *   - `failed` settles the synthesized error described above.
 *   - `processing` keeps polling, after `Retry-After` when Leewou sends it.
 *   - A 408, 429 or 5xx on the read says nothing about the job, which is
 *     still running and will still be charged, so it keeps polling too:
 *     after `Retry-After` (1 to 60 seconds), else 15 seconds.
 *   - Any other non-2xx (`404 not_found`: no such job) is relayed as data.
 */
export const pollJob = async (
    { data, utils, logger }: {
        data: LifecycleTickData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const jobId = data.lifecycle.state.externalRunId;
    if (jobId === undefined) {
        throw Object.assign(
            new Error("leewou job poll without externalRunId in state"),
            { retriable: false },
        );
    }
    const res = await utils.http({
        method: "GET",
        path: "/v1/jobs/" + encodeURIComponent(jobId),
        headers: { Accept: "application/json" },
    });
    const after = Number(res.headers["retry-after"]);
    const retryAfterMs = Number.isFinite(after) && after > 0
        ? Math.min(Math.max(after * 1000, 1_000), 60_000)
        : undefined;
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
        logger.warn("leewou job status lookup transient", {
            jobId,
            status: res.status,
        });
        return { kind: "RUNNING", pollAfterMs: retryAfterMs ?? 15_000 };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const status = utils.json.optionalStr(res.body, "$.status");
    if (status === "completed") {
        if (
            utils.json.optionalGet(
                data.lifecycle.state.data ?? null,
                "$.reused",
            ) === true
        ) {
            // The submit already wrote this request's receipt: 0.
            return { kind: "COMPLETED", httpStatus: 200, output: res.body };
        }
        const charged = utils.json.optionalGet(res.body, "$.credits_charged");
        return {
            kind: "COMPLETED",
            httpStatus: 200,
            output: res.body,
            state: {
                externalRunId: jobId,
                ...(typeof charged === "number"
                    ? { data: { creditsCharged: charged } }
                    : {}),
            },
        };
    }
    if (status === "failed") {
        const code = utils.json.optionalStr(res.body, "$.error.code") ??
            "job_failed";
        logger.warn("leewou job failed", { jobId, code });
        return {
            kind: "COMPLETED",
            httpStatus: code === "not_enough_creators"
                ? 422
                : code === "creator_not_found" || code === "not_found" ||
                        code === "report_unavailable" ||
                        code === "content_unavailable"
                ? 404
                : code === "data_collecting" ||
                        code === "temporarily_unavailable"
                ? 503
                : 500,
            providerHttpStatus: 200,
            output: {
                error: {
                    code,
                    message: utils.json.optionalStr(
                        res.body,
                        "$.error.message",
                    ) ?? "The Leewou job failed.",
                    details: utils.json.optionalGet(
                        res.body,
                        "$.error.details",
                    ) ?? null,
                    job_id: jobId,
                },
            },
        };
    }
    return retryAfterMs !== undefined
        ? { kind: "RUNNING", pollAfterMs: retryAfterMs }
        : { kind: "RUNNING" };
};
