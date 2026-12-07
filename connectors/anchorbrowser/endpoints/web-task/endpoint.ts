import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zWebTaskBody } from "./schema/inputs.ts";

/**
 * `POST /v1/tools/perform-web-task` — an AI agent completes a task in a
 * cloud browser.
 *
 * THE BROWSER IS OURS FOR ONE RUN. Called bare, Perform Web Task opens a
 * browser on the operator's account and leaves it running until its idle
 * timeout, billing browser time nobody can settle and listing it to every
 * caller of the key. So the lifecycle owns the browser end to end:
 *   start: create a session (recording off, 15 minute hard cap, 2 minute
 *          idle timeout), then submit the task into it with `async: true`.
 *   poll:  read `/perform-web-task/{workflowId}/status`; on a terminal
 *          status, END the session (retried on the next tick until Anchor
 *          confirms it, 404 counting as already ended), then, for a billed
 *          run, read the ended session's `credits_used` and `duration`
 *          (also retried until readable, never settled on a guess).
 *   stop:  end the session.
 * The caller never receives the session id, its CDP URL or its live-view
 * URL. Verified live 2026-12-07: the chain above ran end to end and the
 * account showed zero running sessions afterwards.
 *
 * BILLING (design D26/D27): Anchor bills a task as the browser plus the work
 * done in it: 0.01 credit per browser, 0.05 credit per AI step at the default
 * (Standard tier) model, and 0.05 credit per browser hour, pro-rated by the
 * second (docs.anchorbrowser.io/pricing). The ended session reports the
 * exact total as `credits_used`, which settles the run as the vendor's
 * claim; the three modeled lines are the cross-check. The two can differ by
 * well under 0.0001 credit, because the session reports whole seconds and
 * the claim carries five decimals.
 *
 * `max_steps` is REQUIRED at the binding (vendor default 200) and capped at
 * 120, Anchor's documented per-task maximum on every self-serve plan. The
 * billed step count runs one above the agent's own: every run recorded on
 * 2026-12-07 reported `agents[0].steps: 1` and billed `steps: 2`, including
 * one with `max_steps: 1`. So the estimate holds `max_steps + 1` steps, plus
 * the full 15 minute cap the lifecycle sets on the session.
 *
 * Two different ways a task can end without an answer:
 *   - the agent stops short (for example it runs out of steps): the workflow
 *     still COMPLETES, `result.status` is "error" and `result.result` says
 *     why. Anchor bills it, so it settles as a normal 200 (recorded live).
 *   - the workflow itself FAILS: it completes here as a synthesized 500 and
 *     settles at zero, as Firecrawl's failed jobs do.
 */
export default defineEndpoint({
    meta: {
        displayName: "Anchor Perform Web Task",
        summary: "Hand a task to an AI agent that drives a real cloud " +
            "browser.",
        description: "Describe a task in plain language and an AI agent " +
            "completes it in a stealth cloud browser: navigates, clicks, " +
            "fills forms, reads what is on screen, and returns the answer. " +
            "Add `output_schema` to get JSON in a shape you define. Use it " +
            "when the answer needs interaction (search boxes, filters, " +
            "pagination, multi-page flows); when you only need one page's " +
            "HTML, Anchor Web Unlocker is faster and cheaper. Each run gets " +
            "its own fresh browser, ended when the task finishes, so there " +
            "is no saved login or state between runs. Billed per AI step " +
            "(0.05 credit) plus 0.01 credit for the browser and 0.05 credit " +
            "per browser hour; `max_steps` is required and caps the cost. " +
            "Simple tasks finish in 10 to 30 seconds; a run is limited to 15 " +
            "minutes. If the agent cannot finish, for example because it ran " +
            "out of steps, the answer still comes back with " +
            '`result.status` set to "error" and the reason in ' +
            "`result.result`, and the steps it took are billed.",
        docsUrl: "https://docs.anchorbrowser.io/agentic-browser-control/" +
            "ai-task-completion",
        categories: ["agents"],
    },
    request: { method: "POST", path: "/tools/perform-web-task" },
    input: {
        schema: {
            // STRICT: an unknown key is refused, not forwarded. Without it the
            // compiled schema admits `model`, `agent`, `provider` and
            // `human_intervention`, and toRequest would send them to Anchor,
            // undoing the price pinning the input mirror exists for.
            body: zWebTaskBody.extend({
                // PRIMARY limiting knob: required so the estimate is the
                // caller's own ceiling, and capped at Anchor's documented
                // per-task maximum (docs.anchorbrowser.io/pricing, "Max AI
                // steps per task: 120" on every self-serve plan).
                max_steps: zWebTaskBody.shape.max_steps.unwrap().min(1).max(
                    120,
                ),
            }).strict(),
        },
        /** The lifecycle always submits with `async: true`, so the caller
         *  never holds one long request open; the run is polled instead. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, { async: true }),
        }),
    },
    timeouts: { requestMs: 30_000, runMs: 960_000, pollMs: 3_000 },
    lifecycle: {
        state: z.strictObject({
            sessionId: z.string().describe(
                "The browser session this run created and must end.",
            ),
            completed: z.boolean().optional().describe(
                "Set once the workflow was seen COMPLETED: from then on the " +
                    "run only waits to settle, whatever a later status read " +
                    "says.",
            ),
        }),
        start: async ({ data, utils, logger }) => {
            const created = await utils.http({
                method: "POST",
                path: "/v1/sessions",
                body: {
                    session: {
                        recording: { active: false },
                        timeout: { max_duration: 15, idle_timeout: 2 },
                    },
                },
            });
            if (created.status < 200 || created.status >= 300) {
                // 402 out of credits, 403 cost limit, 429 browser limit or
                // creation rate: DATA, zero-billed, no browser exists
                return {
                    kind: "COMPLETED",
                    httpStatus: created.status,
                    output: created.body,
                };
            }
            const sessionId = utils.json.optionalGet(created.body, "$.data.id");
            if (typeof sessionId !== "string" || sessionId === "") {
                throw new Error("Anchor did not return a session id");
            }
            const sessionPath = "/v1/sessions/" + encodeURIComponent(sessionId);
            // End the browser, retrying a transient failure; 404 means it is
            // already gone. After a non-2xx submit no task is attached, so if
            // every attempt fails the 2 minute idle timeout ends it. After a
            // transport failure Anchor may still have accepted the task, which
            // can keep the browser busy until the session's 15 minute cap.
            const abandon = async () => {
                for (let attempt = 0; attempt < 3; attempt++) {
                    try {
                        const gone = await utils.http({
                            method: "DELETE",
                            path: sessionPath,
                        });
                        if (
                            (gone.status >= 200 && gone.status < 300) ||
                            gone.status === 404
                        ) return;
                    } catch (_error) {
                        // transport failure: try again
                    }
                    await utils.sleep(1_000);
                }
                logger.warn("anchor session end failed after 3 attempts");
            };
            let res;
            try {
                res = await utils.request({ queryParams: { sessionId } });
            } catch (error) {
                await abandon();
                throw error;
            }
            if (res.status < 200 || res.status >= 300) {
                logger.warn("anchor task rejected, ending its browser", {
                    status: res.status,
                });
                await abandon();
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const workflowId = utils.json.optionalGet(
                res.body,
                "$.data.workflow_id",
            );
            if (typeof workflowId !== "string" || workflowId === "") {
                await abandon();
                throw new Error("Anchor did not return a workflow id");
            }
            return {
                kind: "RUNNING",
                state: { externalRunId: workflowId, data: { sessionId } },
            };
        },
        poll: async ({ data, utils, logger }) => {
            const workflowId = data.lifecycle.state.externalRunId;
            const sessionId = data.lifecycle.state.data?.sessionId;
            if (workflowId === undefined || sessionId === undefined) {
                throw Object.assign(
                    new Error("anchor poll without workflow or session id"),
                    { retriable: false },
                );
            }
            // Every call in this tick can fail at the transport. None of
            // those failures says anything about the task, and the browser
            // may still be up, so each keeps the run alive for the next
            // tick rather than ending it unsettled.
            let res;
            try {
                res = await utils.http({
                    method: "GET",
                    url: data.request.url + "/" +
                        encodeURIComponent(workflowId) + "/status",
                });
            } catch (error) {
                logger.warn("anchor task status lookup failed", {
                    error: String(error),
                });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            if ([408, 429, 500, 502, 503, 504].includes(res.status)) {
                // the status LOOKUP failed, not the task: the browser is
                // still running, so keep the run alive and back off
                logger.warn("anchor task status lookup transient", {
                    workflowId,
                    status: res.status,
                });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            const ok = res.status >= 200 && res.status < 300;
            const status = ok
                ? utils.json.optionalGet(res.body, "$.data.status")
                : undefined;
            const completedBefore = data.lifecycle.state.data?.completed ===
                true;
            if (completedBefore && status !== "COMPLETED") {
                // A billed run already finished; an unrelated status error now
                // must not turn it into an unbilled error. Still try to end
                // the browser this tick (an earlier end may have failed), then
                // read the status again on the next one.
                logger.warn("anchor completed task status unreadable", {
                    status: res.status,
                });
                try {
                    await utils.http({
                        method: "DELETE",
                        path: "/v1/sessions/" + encodeURIComponent(sessionId),
                    });
                } catch (_error) {
                    // retried on the next tick
                }
                return { kind: "RUNNING", pollAfterMs: 5_000 };
            }
            if (ok && (status === undefined || status === "RUNNING")) {
                return { kind: "RUNNING" };
            }
            // Once COMPLETED is seen, keep that fact across ticks (WHOLE-STATE
            // semantics: the full next state, ids included).
            const settling = status === "COMPLETED"
                ? {
                    state: {
                        externalRunId: workflowId,
                        data: { sessionId, completed: true },
                    },
                }
                : {};
            // Terminal. End the browser before completing: a browser still up
            // keeps billing time. 404 means it is already gone. Any other
            // failure keeps the run alive, and the next tick, which reads
            // the same terminal status, tries again (bounded by runMs).
            const sessionPath = "/v1/sessions/" + encodeURIComponent(sessionId);
            let ended;
            try {
                ended = await utils.http({
                    method: "DELETE",
                    path: sessionPath,
                });
            } catch (error) {
                logger.warn("anchor session end failed, retrying", {
                    error: String(error),
                });
                return { kind: "RUNNING", pollAfterMs: 5_000, ...settling };
            }
            if (
                !(ended.status >= 200 && ended.status < 300) &&
                ended.status !== 404
            ) {
                logger.warn("anchor session end failed, retrying", {
                    status: ended.status,
                });
                return { kind: "RUNNING", pollAfterMs: 5_000, ...settling };
            }
            if (!ok) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            if (status !== "COMPLETED") {
                const message = utils.json.optionalGet(
                    res.body,
                    "$.data.error",
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: utils.json.merge({}, {
                        error: typeof message === "string" && message !== ""
                            ? message
                            : "Anchor web task " + String(status),
                    }),
                };
            }
            // A billed run settles on the ended session's own receipt. A
            // failed or partial read must not settle a guess, so it keeps
            // the run alive and is read again on the next tick.
            let session;
            try {
                session = await utils.http({
                    method: "GET",
                    path: sessionPath,
                });
            } catch (error) {
                logger.warn("anchor session receipt read failed, retrying", {
                    error: String(error),
                });
                return { kind: "RUNNING", pollAfterMs: 5_000, ...settling };
            }
            const reported = session.status >= 200 && session.status < 300
                ? utils.json.optionalGet(session.body, "$.data.credits_used")
                : undefined;
            const creditsUsed = typeof reported === "string"
                ? Number(reported)
                : typeof reported === "number"
                ? reported
                : Number.NaN;
            const seconds = utils.json.optionalGet(
                session.body,
                "$.data.duration",
            );
            if (!Number.isFinite(creditsUsed) || typeof seconds !== "number") {
                logger.warn("anchor session receipt unreadable, retrying", {
                    status: session.status,
                });
                return { kind: "RUNNING", pollAfterMs: 5_000, ...settling };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    status: "COMPLETED",
                    result: utils.json.optionalGet(res.body, "$.data.result") ??
                        null,
                    browser_seconds: seconds,
                    credits_used: creditsUsed,
                },
            };
        },
        stop: async ({ data, utils, logger }) => {
            const sessionId = data.lifecycle.state.data?.sessionId;
            if (sessionId === undefined) return;
            // A stopped run may still have an agent driving the browser, so
            // the idle timeout will not end it. Retry the end; 404 means it
            // is already gone. If every attempt fails, report UNRESOLVED so
            // the host reconciles before money settles (the session's own
            // 15 minute cap is the last backstop).
            let last = "no attempt";
            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    const gone = await utils.http({
                        method: "DELETE",
                        path: "/v1/sessions/" + encodeURIComponent(sessionId),
                    });
                    if (
                        (gone.status >= 200 && gone.status < 300) ||
                        gone.status === 404
                    ) return;
                    last = "status " + String(gone.status);
                } catch (error) {
                    last = String(error);
                }
                await utils.sleep(1_000);
            }
            logger.warn("anchor session end failed after 3 attempts", {
                last,
            });
            return {
                kind: "UNRESOLVED",
                reason: "Anchor session " + sessionId +
                    " not confirmed ended (" + last + ")",
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                browser: {
                    kind: UsageModelKind.PER_CALL,
                    label: "browser",
                    description: "the browser created for the task",
                    consumes: { credit: "default", amount: 0.01 },
                },
                ai_step: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "AI step",
                    description: "one agent step on the default (Standard " +
                        "tier) model",
                    consumes: { credit: "default", amount: 0.05 },
                },
                browser_time: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    label: "browser time",
                    description: "browser time at 0.05 credit per hour, " +
                        "pro-rated by the second",
                    consumes: { credit: "default", amount: 0.05 / 3600 },
                },
            },
        },
        /** The caller's step ceiling plus the one extra step Anchor
         *  counts, and the full 15 minute session cap the lifecycle sets:
         *  the most this run can cost. */
        estimate: ({ data }) => ({
            counts: {
                ai_step: data.input.body.max_steps + 1,
                browser_time: 900,
            },
        }),
        /** Steps the task reported and seconds the ended session ran. */
        evidence: ({ data, utils }) => ({
            counts: {
                ai_step:
                    utils.json.optionalNum(data.output, "$.result.steps") ??
                        0,
                browser_time:
                    utils.json.optionalNum(data.output, "$.browser_seconds") ??
                        0,
            },
        }),
        /** The vendor's own total for the ended session wins (design D27);
         *  plucked so the receipt does not stay in the caller's output. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.credits_used",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
});
