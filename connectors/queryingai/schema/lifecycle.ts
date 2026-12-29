import type { LifecyclePollFn, LifecycleStartFn } from "@shared/core";

/**
 * Shared hybrid sync-with-async-fallback lifecycle for querying.ai task
 * endpoints (`answers/*`, `serp/*`, `search`, `commerce/*`, `social/*`,
 * `ads/*`).
 *
 * Every one of those 19 endpoints submits via its own `POST /v1/<path>` route
 * and waits up to 50 s (30 s on `/v1/search`):
 * - Non-2xx HTTP status -> COMPLETED provider error (zero-billed by engine).
 * - `200` with `task.status === "COMPLETED"` -> COMPLETED 200 in 1 round-trip.
 * - `200` with `task.status === "FAILED"` -> synthesized 500 provider error
 *   (`providerHttpStatus: 200`, zero-billed by engine).
 * - `202` (or `200` with `PENDING`/`PROCESSING`) -> RUNNING with
 *   `externalRunId: task.id`, polled at `GET <origin>/v1/async/task/{id}`.
 *
 * Because both fns derive the status URL from `data.request.url` (no hardcoded
 * path and no `new URL()`), every task-backed endpoint exports byte-identical
 * source and the compiler interns ONE `start` and ONE `poll` in the fnTable.
 *
 * NOTE: Hook bodies execute as plain JS inside the engine — never place TS
 * type annotations inside the function bodies.
 */
export const TASK_TIMEOUTS = {
    requestMs: 65_000,
    runMs: 360_000,
    pollMs: 3_000,
} as const;

export const taskStart: LifecycleStartFn = async ({ data, utils }) => {
    // Cap the server's synchronous hold (RFC 7240) below requestMs (65 s) so
    // long-running tasks return 202 + task.id cleanly for taskPoll instead of
    // timing out the HTTP socket.
    const res = await utils.request({
        headers: {
            ...data.request.headers,
            Prefer: "wait=45",
        },
    });
    if (res.status < 200 || res.status >= 300) {
        return {
            kind: "COMPLETED",
            httpStatus: res.status,
            output: res.body,
        };
    }
    const status = utils.json.optionalGet(res.body, "$.task.status");
    if (status === "COMPLETED") {
        return {
            kind: "COMPLETED",
            httpStatus: 200,
            output: res.body,
        };
    }
    if (status === "FAILED") {
        return {
            kind: "COMPLETED",
            httpStatus: 500,
            providerHttpStatus: res.status,
            output: res.body,
        };
    }
    const taskId = utils.json.optionalGet(res.body, "$.task.id");
    if (typeof taskId !== "string" || taskId === "") {
        throw new Error("querying.ai did not return a task id");
    }
    return {
        kind: "RUNNING",
        state: { externalRunId: taskId },
    };
};

export const taskPoll: LifecyclePollFn = async ({ data, utils, logger }) => {
    const taskId = data.lifecycle.state.externalRunId;
    if (taskId === undefined) {
        throw Object.assign(
            new Error("querying.ai poll without externalRunId in state"),
            { retriable: false },
        );
    }
    const v1Index = data.request.url.indexOf("/v1/");
    const origin = v1Index > 0
        ? data.request.url.slice(0, v1Index)
        : data.request.url;
    const statusUrl = origin + "/v1/async/task/" + encodeURIComponent(taskId);
    const res = await utils.http({ method: "GET", url: statusUrl });
    if (
        res.status === 408 || res.status === 429 ||
        res.status === 500 || res.status === 502 ||
        res.status === 503 || res.status === 504
    ) {
        logger.warn("querying.ai task poll transient error", {
            taskId,
            status: res.status,
        });
        return { kind: "RUNNING", pollAfterMs: 5_000 };
    }
    if (res.status < 200 || res.status >= 300) {
        return {
            kind: "COMPLETED",
            httpStatus: res.status,
            output: res.body,
        };
    }
    const status = utils.json.optionalGet(res.body, "$.task.status");
    if (status === "COMPLETED") {
        return {
            kind: "COMPLETED",
            httpStatus: 200,
            output: res.body,
        };
    }
    if (status === "FAILED") {
        return {
            kind: "COMPLETED",
            httpStatus: 500,
            providerHttpStatus: 200,
            output: res.body,
        };
    }
    return { kind: "RUNNING" };
};

export const taskLifecycle = {
    start: taskStart,
    poll: taskPoll,
};
