import type {
    HookLogger,
    HttpResult,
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
 * happen, the run waits and sends the submit again itself (see the submit).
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
 * request's 0 in state (with `reused`) and the poll keeps it. An
 * idempotent replay repeats `X-Reused-Job`, so a submit the poll re-sends
 * after losing a reused job's first answer is recorded as reused too.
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
 *   - AN UNANSWERED SUBMIT KEEPS THE RUN OPEN (the heygen `video.ts`
 *     pattern). Three answers leave a job that may exist, and be charged,
 *     without any answer naming it:
 *       - a POST lost in transit, which may have arrived;
 *       - any `409 conflict`. Leewou answers `conflict` both for "a request
 *         with this Idempotency-Key is still running" (an earlier attempt
 *         of this start, still being accepted) and for "this key was used
 *         with a different request"; the two share one code and nothing
 *         documented tells them apart. The second can't happen here: the
 *         key is this run's own and every attempt of the run sends the same
 *         body;
 *       - a gateway's answer (a 502 or 504, or a 408 or 5xx without
 *         Leewou's `{error: {code}}` envelope): the proxy in front of
 *         Leewou gave up or lost the connection, which can happen after
 *         Leewou accepted the job.
 *     The run stays `RUNNING` with no job id (`stage: "submit"`), and the
 *     poll sends the same submit again under the same key until Leewou
 *     names the job or replays its answer. It doesn't depend on the host
 *     retrying a failed start. A key that is somehow mismatched stays 409
 *     on every re-send and settles at the cap below, zero-billed.
 *   - Leewou's own error answer (its `{error: {code}}` envelope, a 5xx
 *     included) is final: Leewou refused the request, created and charged
 *     nothing, and freed the key. It is relayed as data at once, so a
 *     `data_collecting` reaches the agent now, not after the re-sends.
 *   - A 2xx is settled by `acceptedJob`. The poll settles a re-sent
 *     submit's 2xx with an identical copy of it (and of `retryAfterMs`): a
 *     fn compiles to standalone source, with no module scope to share a
 *     helper through.
 */
export const submitJob = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    /** `Retry-After` seconds as a poll delay, clamped to 1-60 seconds. */
    const retryAfterMs = (r: HttpResult | undefined): number | undefined => {
        const after = Number(r?.headers["retry-after"]);
        return Number.isFinite(after) && after > 0
            ? Math.min(Math.max(after * 1000, 1_000), 60_000)
            : undefined;
    };
    /**
     * A 2xx submit answer. A job that comes back finished settles on it
     * with its receipt: 0 when `X-Reused-Job: true`, whatever its body says
     * (the rule for a reused job still running too), else its
     * `credits_charged`. One still processing is named in state (with this
     * request's 0 when reused) and read after `Retry-After`.
     */
    const acceptedJob = (r: HttpResult): LifecycleOutcome => {
        const jobId = utils.json.optionalStr(r.body, "$.id");
        if (jobId === undefined) {
            // A keyed retry would replay this same answer.
            throw Object.assign(
                new Error("leewou job submit returned no job id"),
                { retriable: false },
            );
        }
        const reused = r.headers["x-reused-job"] === "true";
        if (utils.json.optionalStr(r.body, "$.status") === "completed") {
            const charged = reused
                ? 0
                : utils.json.optionalGet(r.body, "$.credits_charged");
            return {
                kind: "COMPLETED",
                httpStatus: r.status,
                output: r.body,
                state: {
                    externalRunId: jobId,
                    ...(typeof charged === "number"
                        ? { data: { creditsCharged: charged } }
                        : {}),
                },
            };
        }
        // Still processing. Leewou says when to look again, in seconds.
        const after = retryAfterMs(r);
        return {
            kind: "RUNNING",
            state: {
                externalRunId: jobId,
                ...(reused
                    ? { data: { creditsCharged: 0, reused: true } }
                    : {}),
            },
            ...(after !== undefined ? { pollAfterMs: after } : {}),
        };
    };

    const res = await utils.request({
        headers: {
            ...data.request.headers,
            "Idempotency-Key": data.run.runId + ":submit",
            Prefer: "respond-async",
        },
    }).catch((error) => {
        // Only a call that failed in transit: it may have arrived.
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (
        res === undefined || res.status === 409 ||
        // A gateway's answer, not Leewou's: a 502 or 504 (Leewou never
        // answers either), or a 408 or 5xx without Leewou's error envelope.
        res.status === 502 || res.status === 504 ||
        ((res.status === 408 || res.status >= 500) &&
            typeof utils.json.optionalGet(res.body, "$.error.code") !==
                "string")
    ) {
        logger.warn("leewou job submit unanswered", {
            status: res?.status ?? 0,
        });
        return {
            kind: "RUNNING",
            state: { stage: "submit" },
            pollAfterMs: retryAfterMs(res) ?? 5_000,
        };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    return acceptedJob(res);
};

/**
 * POLL `GET /v1/jobs/{id}`.
 *   - `completed` settles 200 with the job and its receipt (0 for a
 *     reused job, whatever the job says).
 *   - `failed` settles the synthesized error described above.
 *   - `processing` keeps polling, after `Retry-After` when Leewou sends it.
 *   - A read lost in transit, or a 408, 429 or 5xx on it, says nothing
 *     about the job, which is still running and will still be charged, so
 *     it keeps polling too: after `Retry-After` (1 to 60 seconds), else 15
 *     seconds. A throw here would end the run (`run()` doesn't retry a
 *     tick) with the job still running and nobody to settle it.
 *   - Any other non-2xx (`404 not_found`: no such job) is relayed as data.
 *   - While the submit is unanswered (`stage: "submit"`, see the submit)
 *     there is no job to read: the tick sends the same submit again under
 *     the same key, and a 2xx is settled by `acceptedJob`, as on the first
 *     send. A finished job settles on that answer with its receipt (a
 *     replay of this run's own job states its charge; 0 when reused); a
 *     later read could fail or return a different status, and must not
 *     decide a job that already finished. One still processing is read
 *     after `Retry-After`.
 *     A re-send still unanswered (lost in transit, 408, 409, 429 or 5xx,
 *     Leewou's own included: a refusal before Leewou checks the key, such
 *     as a rate limit, says nothing about the job an earlier send may have
 *     started) waits `Retry-After` (1 to 60 seconds), else 5 seconds. The
 *     `MAX_SUBMIT_RESENDS`th re-send still unanswered settles as
 *     zero-billed data (a lost call throws): Leewou answers an accepted
 *     submit in about a second, so a key still "running" by then is
 *     stuck. Any other answer is Leewou's to that submit and ends the run
 *     as data.
 */
export const pollJob = async (
    { data, utils, logger }: {
        data: LifecycleTickData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    /** Re-sends of an unanswered submit before the run settles (D4). */
    const MAX_SUBMIT_RESENDS = 10;
    // Identical copies of submitJob's (fns can't share a helper).
    /** `Retry-After` seconds as a poll delay, clamped to 1-60 seconds. */
    const retryAfterMs = (r: HttpResult | undefined): number | undefined => {
        const after = Number(r?.headers["retry-after"]);
        return Number.isFinite(after) && after > 0
            ? Math.min(Math.max(after * 1000, 1_000), 60_000)
            : undefined;
    };
    /**
     * A 2xx submit answer. A job that comes back finished settles on it
     * with its receipt: 0 when `X-Reused-Job: true`, whatever its body says
     * (the rule for a reused job still running too), else its
     * `credits_charged`. One still processing is named in state (with this
     * request's 0 when reused) and read after `Retry-After`.
     */
    const acceptedJob = (r: HttpResult): LifecycleOutcome => {
        const jobId = utils.json.optionalStr(r.body, "$.id");
        if (jobId === undefined) {
            // A keyed retry would replay this same answer.
            throw Object.assign(
                new Error("leewou job submit returned no job id"),
                { retriable: false },
            );
        }
        const reused = r.headers["x-reused-job"] === "true";
        if (utils.json.optionalStr(r.body, "$.status") === "completed") {
            const charged = reused
                ? 0
                : utils.json.optionalGet(r.body, "$.credits_charged");
            return {
                kind: "COMPLETED",
                httpStatus: r.status,
                output: r.body,
                state: {
                    externalRunId: jobId,
                    ...(typeof charged === "number"
                        ? { data: { creditsCharged: charged } }
                        : {}),
                },
            };
        }
        // Still processing. Leewou says when to look again, in seconds.
        const after = retryAfterMs(r);
        return {
            kind: "RUNNING",
            state: {
                externalRunId: jobId,
                ...(reused
                    ? { data: { creditsCharged: 0, reused: true } }
                    : {}),
            },
            ...(after !== undefined ? { pollAfterMs: after } : {}),
        };
    };

    const state = data.lifecycle.state;
    if (state.stage === "submit") {
        const sent = await utils.request({
            headers: {
                ...data.request.headers,
                "Idempotency-Key": data.run.runId + ":submit",
                Prefer: "respond-async",
            },
        }).catch((error) => {
            if (error?.retriable === true) return undefined;
            throw error;
        });
        if (
            sent === undefined || sent.status === 408 ||
            sent.status === 409 || sent.status === 429 || sent.status >= 500
        ) {
            // `attempts` counts the polls before this one, so this tick is
            // re-send number attempts + 1.
            const resend = state.timing.attempts + 1;
            logger.warn("leewou job submit still unanswered", {
                status: sent?.status ?? 0,
                resend,
            });
            if (resend >= MAX_SUBMIT_RESENDS) {
                if (sent === undefined) {
                    throw Object.assign(
                        new Error("leewou job submit never answered"),
                        { retriable: false },
                    );
                }
                return {
                    kind: "COMPLETED",
                    httpStatus: sent.status,
                    output: sent.body,
                };
            }
            return {
                kind: "RUNNING",
                pollAfterMs: retryAfterMs(sent) ?? 5_000,
            };
        }
        if (sent.status < 200 || sent.status >= 300) {
            return {
                kind: "COMPLETED",
                httpStatus: sent.status,
                output: sent.body,
            };
        }
        // A present state replaces the whole fn-state: `stage` goes.
        return acceptedJob(sent);
    }
    const jobId = state.externalRunId;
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
    }).catch((error) => {
        // A read lost in transit: the job keeps running.
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (res === undefined) {
        logger.warn("leewou job status lookup lost in transit", { jobId });
        return { kind: "RUNNING", pollAfterMs: 15_000 };
    }
    const after = retryAfterMs(res);
    if (res.status === 408 || res.status === 429 || res.status >= 500) {
        logger.warn("leewou job status lookup transient", {
            jobId,
            status: res.status,
        });
        return { kind: "RUNNING", pollAfterMs: after ?? 15_000 };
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
    return after !== undefined
        ? { kind: "RUNNING", pollAfterMs: after }
        : { kind: "RUNNING" };
};
