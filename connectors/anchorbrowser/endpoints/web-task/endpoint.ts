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
 *   poll:  read `/perform-web-task/{workflowId}/status` until the run is
 *          over, then END the session, read the ended session's receipt
 *          (`credits_used`, `duration`, `steps`) and settle on it.
 *   stop:  end the session, read its receipt and settle on it.
 * The caller never receives the session id, its CDP URL or its live-view
 * URL.
 *
 * EVERY RUN THAT USED A BROWSER SETTLES ON THAT BROWSER'S RECEIPT. Anchor
 * charges per session, not per task: the ended session's `credits_used`
 * covers the browser, its time, its data transfer and every AI step taken
 * in it, whether or not the task finished (recorded 2026-12-29: a run
 * stopped while its agent was still working read `steps: 5` and
 * `credits_used: "0.26146"` at once). So every way a run can end after
 * its task was sent ends the browser, reads the receipt and answers 200:
 *   - the workflow COMPLETED: `result` is the agent's answer. An agent
 *     that stops short (it ran out of steps, the browser ended under it)
 *     still completes, with `result.status` "error" and the reason.
 *   - the workflow FAILED, or its status can no longer be read: `status`
 *     is "FAILED" and `result` holds the reason.
 *   - the submit got no verdict (no answer, a 408 or a 5xx, which a hop
 *     in front of Anchor can send after the task was accepted, or an
 *     answer that names no task): Anchor may have accepted the task, so
 *     the run stays open instead of failing as retriable (a retry would
 *     start the task a second time). The browser is ended and the run
 *     answers `status` "FAILED".
 *   - the run was stopped: `status` is "STOPPED". A stop that returned
 *     nothing would read as nothing owed. A run stopped after its
 *     workflow had COMPLETED (it was only waiting to settle) reads
 *     "COMPLETED", with the agent's answer when one more status read
 *     returns it: the run state holds ids and billing signals, never
 *     the answer itself. A run stopped after the poll had found it over
 *     without an answer reads "FAILED", as the poll would have said.
 * A run settles at zero in two cases only: no browser was created (Anchor
 * refused the session), or Anchor refused the task at submit (a 4xx
 * other than 408), where the answer is Anchor's own error and the
 * operator keeps the 0.01 credit of the browser it had created. A
 * refused task whose browser could not be ended at once stays open until
 * Anchor confirms the end, then answers the same status: no run
 * completes while its browser may still be up. Every refusal carries
 * its status in the body as `refused`, because `fromError` gets no HTTP
 * status: with it a refusal about the operator's key, account or rate
 * limit (401, 402, 403, 429) reads `provider_unavailable` whatever its
 * wording, at once or late. Anchor's words are not relayed when they
 * name the session, which a 410 does.
 *
 * A tick of a run that is already over (`stage` "completed" or "ended")
 * ends the browser before it reads anything else, and returns at once
 * while Anchor has not confirmed the end: 2xx, which a DELETE on a
 * session that had already ended also answers, or 404 for a session
 * Anchor no longer knows. The confirmation is kept (`ended: true`), so
 * later ticks and a later stop only read the receipt, and read it again
 * until it is final: a session that still reads "running" reports
 * `credits_used: "0.00000"`. The final receipt's three numbers are kept
 * as well (`receipt`), so waiting for the answer can never cost the
 * receipt. A workflow seen COMPLETED keeps that fact (`stage:
 * "completed"`), so a later status error cannot replace the agent's
 * answer with a failure. The answer itself cannot be kept (the run state
 * holds ids and billing signals, never payloads), so such a run reads
 * the status again on up to twelve ticks after its browser ended and
 * then settles on its receipt, saying the answer could not be read. A
 * run that was over without an answer (`stage: "ended"`) does not wait
 * for one.
 *
 * BILLING (design D26/D27): 0.01 credit per browser, 0.05 credit per AI
 * step at the default (Standard tier) model, and 0.05 credit per browser
 * hour (docs.anchorbrowser.io/pricing). The receipt charges browser time
 * by the second: a session that lived 1 s read `credits_used: "0.01002"`
 * (measured 2026-12-29). The receipt settles the run as the vendor's
 * claim; the three modeled lines are the cross-check. The receipt also
 * carries data transfer (0.2 credit per GB without the Anchor proxy),
 * which no response reports in bytes and no line models. On example.com
 * the claim and the lines agree to 0.00001 credit (recorded 2026-12-07);
 * on pages with images the claim ran 0.0011 and 0.0015 credit above them
 * in the two runs recorded on 2026-12-29.
 *
 * `max_steps` is REQUIRED at the binding (vendor default 200) and capped at
 * 120, the "Max AI steps per task" of Anchor's Free, Starter and Team
 * plans. The billed step count runs one above the agent's own: every run
 * recorded on 2026-12-07 reported `agents[0].steps: 1` and billed
 * `steps: 2`, including one with `max_steps: 1`. So the estimate holds
 * `max_steps + 1` steps, plus the full 15 minute cap the lifecycle sets on
 * the session. Evidence counts the session's own `steps`, the billed
 * count, which is there whether or not the task reported one.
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
            "its own fresh browser, ended when the run ends, so there is " +
            "no saved login or state between runs. The answer is " +
            "`{status, result, browser_seconds, billed_steps}`, with the " +
            "agent's answer in `result.result`. Billed from Anchor's " +
            "receipt for the browser: 0.05 credit per AI step, 0.01 " +
            "credit for the browser, 0.05 credit per browser hour, and " +
            "data transfer at 0.2 credit per GB. `max_steps` is required " +
            "and bounds the step cost.",
        notes: [
            "Simple tasks finish in 10 to 30 seconds. A run is limited to " +
            "15 minutes.",
            "Check `result.status` (`success`, `partial` or `error`) " +
            "before using `result.result`. A task that could not finish, " +
            "for example because it ran out of steps or its run was " +
            'stopped, still answers 200 with `result.status` "error" ' +
            "and the reason in `result.result`, and the steps it took " +
            "are billed.",
            "Anchor bills one step more than the agent counts, so a run " +
            "can bill up to `max_steps` + 1 steps. `billed_steps` is the " +
            "number that was billed.",
            "The estimate covers the browser, `max_steps` + 1 steps and " +
            "15 minutes of browser time. Data transfer is billed on top " +
            "of it, about 0.001 credit for a task that loads a few pages.",
        ],
        docsUrl: "https://docs.anchorbrowser.io/agentic-browser-control/" +
            "ai-task-completion",
        categories: ["agents", "browser-automation"],
    },
    request: { method: "POST", path: "/tools/perform-web-task" },
    input: {
        schema: {
            // STRICT: an unknown key is refused, not forwarded. Without it the
            // compiled schema admits `model`, `agent`, `provider`,
            // `human_intervention` and `secret_values`, and toRequest would
            // send them to Anchor, undoing what the input mirror leaves out.
            body: zWebTaskBody.extend({
                // PRIMARY limiting knob: required so the estimate is the
                // caller's own ceiling, and capped at Anchor's documented
                // per-task maximum (docs.anchorbrowser.io/pricing, "Max AI
                // steps per task: 120" on the Free, Starter and Team plans).
                // Described HERE: `.unwrap()` keeps only the inner schema,
                // and the mirror's text ("vendor default 200") is not true
                // of the bound field.
                max_steps: zWebTaskBody.shape.max_steps.unwrap().min(1).max(
                    120,
                ).describe(
                    "The most steps the agent may take, from 1 to 120. " +
                        "Each step is billed, and Anchor bills one step " +
                        "more than the agent counts, so this bounds the " +
                        "step cost at `max_steps` + 1 steps.",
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
            ended: z.boolean().describe(
                "Set once Anchor confirmed the session ended: from then on " +
                    "only its receipt is read.",
            ).optional(),
            refused: z.number().int().describe(
                "The status Anchor refused the task with, kept while the " +
                    "session end is not confirmed yet.",
            ).optional(),
            misses: z.number().int().describe(
                "Ticks in a row, after the browser ended, on which a " +
                    "completed workflow's answer could not be read again.",
            ).optional(),
            receipt: z.strictObject({
                credits: z.number().describe(
                    "The ended session's credits_used.",
                ),
                seconds: z.number().describe(
                    "The ended session's duration, in seconds.",
                ),
                steps: z.number().describe(
                    "The AI steps the ended session billed.",
                ),
            }).describe(
                "The ended session's receipt, kept once it was read while " +
                    "the task's answer is still awaited.",
            ).optional(),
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
                // 401 wrong key, 402 out of credits, 403 cost limit, 429
                // browser limit or creation rate: DATA, zero-billed, no
                // browser exists. `fromError` gets no HTTP status, so the
                // status rides in the body as `refused`.
                return {
                    kind: "COMPLETED",
                    httpStatus: created.status,
                    output: utils.json.merge(
                        typeof created.body === "string"
                            ? { error: created.body }
                            : created.body,
                        { refused: created.status },
                    ),
                };
            }
            const sessionId = utils.json.optionalGet(created.body, "$.data.id");
            if (typeof sessionId !== "string" || sessionId === "") {
                throw new Error("Anchor did not return a session id");
            }
            const sessionPath = "/v1/sessions/" + encodeURIComponent(sessionId);
            // Ends the browser once. True when Anchor confirms it: 2xx, or
            // 404 for a session it no longer knows.
            const endBrowser = async () => {
                try {
                    const gone = await utils.http({
                        method: "DELETE",
                        path: sessionPath,
                        requestMs: 10_000,
                    });
                    return (gone.status >= 200 && gone.status < 300) ||
                        gone.status === 404;
                } catch (_error) {
                    return false;
                }
            };
            let res;
            try {
                res = await utils.request({ queryParams: { sessionId } });
            } catch (error) {
                logger.warn("anchor task submit unanswered", {
                    error: String(error),
                });
            }
            if (
                res !== undefined && res.status >= 400 && res.status < 500 &&
                res.status !== 408
            ) {
                // Anchor refused the task, so nothing runs in the browser.
                // End it, retrying a transient failure, and relay the
                // refusal as data.
                logger.warn("anchor task rejected, ending its browser", {
                    status: res.status,
                });
                let isEnded = false;
                for (let attempt = 0; attempt < 3 && !isEnded; attempt++) {
                    if (attempt > 0) await utils.sleep(1_000);
                    isEnded = await endBrowser();
                }
                if (!isEnded) {
                    // The browser may still be up, so the run does not
                    // complete yet: the poll keeps ending it and answers
                    // the refusal once Anchor confirms. Only the status is
                    // kept (state holds no payloads), so that answer names
                    // it without Anchor's own words.
                    logger.warn("anchor session end failed after 3 attempts", {
                        sessionId,
                    });
                    return {
                        kind: "RUNNING",
                        pollAfterMs: 5_000,
                        state: {
                            stage: "ended",
                            data: { sessionId, refused: res.status },
                        },
                    };
                }
                // Anchor's own words, unless they name the session, which
                // the caller never receives (measured 2026-12-29: a submit
                // into an ended session answers 410 "Session <id> is not
                // running").
                const said = typeof res.body === "string"
                    ? { error: res.body }
                    : res.body;
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: utils.json.merge(
                        JSON.stringify(said ?? null).includes(sessionId)
                            ? {
                                error: "Anchor refused the task, and its " +
                                    "browser was ended.",
                            }
                            : said,
                        { refused: res.status },
                    ),
                };
            }
            const workflowId =
                res !== undefined && res.status >= 200 && res.status < 300
                    ? utils.json.optionalGet(res.body, "$.data.workflow_id")
                    : undefined;
            if (typeof workflowId === "string" && workflowId !== "") {
                return {
                    kind: "RUNNING",
                    state: { externalRunId: workflowId, data: { sessionId } },
                };
            }
            // THE SUBMIT GOT NO VERDICT: no answer, an answer that names no
            // task, or a 408 or 5xx, which a hop in front of Anchor can
            // send after the task was accepted. Anchor may have accepted
            // it, and the call takes no idempotency key, so a retriable
            // failure here could start the task a second time. The run
            // stays open instead: end the browser now (an accepted task
            // stops with it) and let the poll settle on the receipt,
            // ending the browser first if this attempt was not confirmed.
            if (res !== undefined) {
                logger.warn("anchor task submit answered without a verdict", {
                    status: res.status,
                });
            }
            const isEnded = await endBrowser();
            return {
                kind: "RUNNING",
                pollAfterMs: 1_000,
                state: {
                    stage: "ended",
                    data: isEnded ? { sessionId, ended: true } : { sessionId },
                },
            };
        },
        poll: async ({ data, utils, logger }) => {
            const state = data.lifecycle.state;
            const sessionId = state.data?.sessionId;
            if (sessionId === undefined) {
                throw Object.assign(
                    new Error("anchor poll without a session id"),
                    { retriable: false },
                );
            }
            const workflowId = state.externalRunId;
            const wasCompleted = state.stage === "completed";
            const wasOver = wasCompleted || state.stage === "ended";
            const refused = state.data?.refused;
            const sessionPath = "/v1/sessions/" + encodeURIComponent(sessionId);
            // Ends the browser once. True when Anchor confirms it: 2xx, or
            // 404 for a session it no longer knows.
            const endBrowser = async () => {
                try {
                    const gone = await utils.http({
                        method: "DELETE",
                        path: sessionPath,
                    });
                    if (
                        (gone.status >= 200 && gone.status < 300) ||
                        gone.status === 404
                    ) {
                        return true;
                    }
                    logger.warn("anchor session end failed, retrying", {
                        status: gone.status,
                    });
                } catch (error) {
                    logger.warn("anchor session end failed, retrying", {
                        error: String(error),
                    });
                }
                return false;
            };
            // A RUN THAT IS ALREADY OVER ENDS ITS BROWSER BEFORE ANYTHING
            // ELSE. A browser still up keeps billing time, and an agent
            // still in it keeps taking steps. Until Anchor confirms the end
            // nothing else is read: the tick returns, the state is carried
            // forward as it is, and the next tick tries again (bounded by
            // runMs).
            let isEnded = state.data?.ended === true;
            if (wasOver && !isEnded) {
                isEnded = await endBrowser();
                if (!isEnded) return { kind: "RUNNING", pollAfterMs: 5_000 };
            }
            if (refused !== undefined && isEnded) {
                // Anchor had refused the task at submit and start could not
                // confirm the browser ended. It is ended now, so the run
                // answers the refusal: non-2xx, settled at zero, as a
                // refusal whose browser ended at once is. Only its status
                // was kept, and it rides in the body for `fromError`.
                // merge() types the literal as Json beside the settled
                // output's shape.
                return {
                    kind: "COMPLETED",
                    httpStatus: refused,
                    output: utils.json.merge({}, {
                        error: "Anchor refused the task, and its browser " +
                            "was ended.",
                        refused,
                    }),
                };
            }
            // WHAT THE TASK SAYS ON THIS TICK. `answer` is the agent's
            // result of a COMPLETED workflow; `reason` says why the run is
            // over without one. Both stay undefined while the task runs
            // and when the lookup itself fails: a failed lookup says
            // nothing about the task.
            let answer;
            let reason;
            let isLookupDown = false;
            if (workflowId === undefined) {
                reason = "Anchor did not confirm the task submit, so its " +
                    "browser was ended.";
            } else {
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
                }
                if (
                    res === undefined ||
                    [408, 429, 500, 502, 503, 504].includes(res.status)
                ) {
                    isLookupDown = true;
                    if (res !== undefined) {
                        logger.warn("anchor task status lookup transient", {
                            workflowId,
                            status: res.status,
                        });
                    }
                } else if (res.status < 200 || res.status >= 300) {
                    // The status can no longer be read (an unknown workflow,
                    // a refused call). The vendor's words stay out of the
                    // answer: a refusal here can be about the operator's
                    // account.
                    reason = "Anchor answered " + String(res.status) +
                        " for the task's status, so its browser was ended.";
                } else {
                    const status = utils.json.optionalGet(
                        res.body,
                        "$.data.status",
                    );
                    if (status === "COMPLETED") {
                        answer = {
                            status: "COMPLETED",
                            result: utils.json.optionalGet(
                                res.body,
                                "$.data.result",
                            ) ?? null,
                        };
                    } else if (status !== undefined && status !== "RUNNING") {
                        // FAILED, the only other status Anchor documents.
                        // Its own words are the reason, unless they name
                        // the session.
                        const said = utils.json.optionalGet(
                            res.body,
                            "$.data.error",
                        );
                        reason = typeof said === "string" && said !== "" &&
                                !said.includes(sessionId)
                            ? said
                            : "Anchor web task " + String(status);
                    }
                }
            }
            // A run that was already over without an answer does not wait
            // for one: a tick that learns nothing new answers as stop would.
            if (
                wasOver && !wasCompleted && answer === undefined &&
                reason === undefined
            ) {
                reason = "The task did not complete, so its browser was " +
                    "ended.";
            }
            // A workflow seen COMPLETED answers with the agent's result: a
            // later status error must not turn it into a failure. Such a
            // tick waits for the answer to be readable again, on twelve
            // ticks at most (a minute, or three while the lookup is down),
            // counted once the browser has ended. The run state holds no
            // payloads, so nothing else can return the answer: after that
            // the run settles on its receipt and says the answer could not
            // be read.
            let misses = 0;
            if (wasCompleted && answer === undefined) {
                misses = (state.data?.misses ?? 0) + 1;
                reason = misses < 12
                    ? undefined
                    : "The task completed, but its answer could not be " +
                        "read again.";
            }
            if (reason !== undefined) {
                answer = {
                    status: wasCompleted ? "COMPLETED" : "FAILED",
                    result: { status: "error", result: reason, error: reason },
                };
            }
            if (answer === undefined && !wasOver) {
                // the task is still running; a failed lookup backs off
                return isLookupDown
                    ? { kind: "RUNNING", pollAfterMs: 15_000 }
                    : { kind: "RUNNING" };
            }
            // THE RUN IS OVER. Keep that across ticks (WHOLE-STATE
            // semantics: the full next state, ids included). The tick that
            // finds it over ends the browser at once; a failed end keeps
            // the run alive, and the next tick starts with it.
            const pollAfterMs = isLookupDown ? 15_000 : 5_000;
            const over = {
                ...(workflowId !== undefined
                    ? { externalRunId: workflowId }
                    : {}),
                stage: wasCompleted || answer?.status === "COMPLETED"
                    ? "completed"
                    : "ended",
            };
            if (!isEnded) {
                isEnded = await endBrowser();
                if (!isEnded) {
                    return {
                        kind: "RUNNING",
                        pollAfterMs,
                        state: { ...over, data: { sessionId } },
                    };
                }
            }
            // The end is confirmed and stays confirmed: from here a tick
            // only reads, so a later failed DELETE cannot hold up a receipt
            // that is readable. The run settles on the ended session's own
            // receipt, read as soon as the end is confirmed. Its three
            // numbers are kept (billing signals are what the run state is
            // for), so waiting for the answer can never cost the receipt.
            // A failed or partial read must not settle a guess: it keeps
            // the run alive and is read again on the next tick.
            let receipt = state.data?.receipt;
            if (receipt === undefined) {
                let session;
                try {
                    session = await utils.http({
                        method: "GET",
                        path: sessionPath,
                    });
                } catch (error) {
                    logger.warn(
                        "anchor session receipt read failed, retrying",
                        { error: String(error) },
                    );
                }
                if (session !== undefined) {
                    const reported = utils.json.optionalGet(
                        session.body,
                        "$.data.credits_used",
                    );
                    const creditsUsed =
                        typeof reported === "string" && reported !== ""
                            ? Number(reported)
                            : typeof reported === "number"
                            ? reported
                            : Number.NaN;
                    const seconds = utils.json.optionalGet(
                        session.body,
                        "$.data.duration",
                    );
                    const steps = utils.json.optionalGet(
                        session.body,
                        "$.data.steps",
                    );
                    const sessionStatus = utils.json.optionalGet(
                        session.body,
                        "$.data.status",
                    );
                    if (
                        session.status >= 200 && session.status < 300 &&
                        typeof sessionStatus === "string" &&
                        sessionStatus !== "running" &&
                        Number.isFinite(creditsUsed) && creditsUsed >= 0 &&
                        typeof seconds === "number" &&
                        Number.isFinite(seconds) && seconds >= 0
                    ) {
                        receipt = {
                            credits: creditsUsed,
                            seconds,
                            steps: typeof steps === "number" &&
                                    Number.isFinite(steps) && steps >= 0
                                ? steps
                                : 0,
                        };
                    } else {
                        logger.warn(
                            "anchor session receipt not final, retrying",
                            { status: session.status },
                        );
                    }
                }
            }
            if (answer === undefined || receipt === undefined) {
                // the receipt, the task's answer or both are still to be
                // read on a later tick
                return {
                    kind: "RUNNING",
                    pollAfterMs,
                    state: {
                        ...over,
                        data: {
                            sessionId,
                            ended: true,
                            ...(misses > 0 ? { misses } : {}),
                            ...(receipt !== undefined ? { receipt } : {}),
                        },
                    },
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    status: answer.status,
                    result: answer.result,
                    browser_seconds: receipt.seconds,
                    billed_steps: receipt.steps,
                    credits_used: receipt.credits,
                },
            };
        },
        stop: async ({ data, utils, logger }) => {
            const state = data.lifecycle.state;
            const sessionId = state.data?.sessionId;
            if (sessionId === undefined) return;
            // A stopped run may still have an agent driving the browser, so
            // the idle timeout will not end it: end it here, then read its
            // receipt, so what Anchor charged for the steps already taken
            // settles with the stop. Each call gets 10 seconds and the two
            // are tried up to four times. If Anchor never confirms the end,
            // or the receipt stays unread, report UNRESOLVED so the host
            // reconciles before money settles (the session's own 15 minute
            // cap is the last backstop).
            const sessionPath = "/v1/sessions/" + encodeURIComponent(sessionId);
            // WHAT THE STOP SAYS ABOUT THE TASK. A run the poll had already
            // found over was only waiting to settle, so it is not reported
            // as stopped. A workflow that had COMPLETED reads "COMPLETED",
            // and its answer is read once more: the run state holds ids
            // and billing signals, never the answer itself. A run that was
            // over without an answer (`stage: "ended"`: the workflow
            // failed, its status could not be read, or the submit was
            // never answered) reads "FAILED", as the poll would have
            // answered it; the vendor's words for the failure are not kept.
            let status = "STOPPED";
            let reason = "The run was stopped before the task finished, " +
                "so its browser was ended.";
            let answer;
            const workflowId = state.externalRunId;
            if (state.stage === "ended") {
                status = "FAILED";
                reason = workflowId === undefined
                    ? "Anchor did not confirm the task submit, so its " +
                        "browser was ended."
                    : "The task did not complete, so its browser was ended.";
            }
            if (state.stage === "completed" && workflowId !== undefined) {
                status = "COMPLETED";
                reason = "The task completed, but its answer could not be " +
                    "read again before the run ended.";
                try {
                    const res = await utils.http({
                        method: "GET",
                        url: data.request.url + "/" +
                            encodeURIComponent(workflowId) + "/status",
                        requestMs: 10_000,
                    });
                    if (
                        res.status >= 200 && res.status < 300 &&
                        utils.json.optionalGet(res.body, "$.data.status") ===
                            "COMPLETED"
                    ) {
                        answer = utils.json.optionalGet(
                            res.body,
                            "$.data.result",
                        );
                    }
                } catch (_error) {
                    // the answer stays unread
                }
            }
            // an end the poll already confirmed is not sent again
            let isEnded = state.data?.ended === true;
            let last = "no attempt";
            for (let attempt = 0; attempt < 4; attempt++) {
                if (attempt > 0) await utils.sleep(1_000);
                try {
                    if (!isEnded) {
                        const gone = await utils.http({
                            method: "DELETE",
                            path: sessionPath,
                            requestMs: 10_000,
                        });
                        isEnded = (gone.status >= 200 && gone.status < 300) ||
                            gone.status === 404;
                        if (!isEnded) {
                            last = "the end answered " + String(gone.status);
                            continue;
                        }
                    }
                    if (state.data?.refused !== undefined) {
                        // a task Anchor refused at submit settles at zero;
                        // the status rides in the body for `fromError`,
                        // as in the poll
                        return {
                            kind: "COMPLETED",
                            httpStatus: state.data.refused,
                            output: utils.json.merge({}, {
                                error: "Anchor refused the task, and its " +
                                    "browser was ended.",
                                refused: state.data.refused,
                            }),
                        };
                    }
                    // a receipt the poll already read is not read again
                    let receipt = state.data?.receipt;
                    if (receipt === undefined) {
                        const session = await utils.http({
                            method: "GET",
                            path: sessionPath,
                            requestMs: 10_000,
                        });
                        const isRead = session.status >= 200 &&
                            session.status < 300;
                        const reported = utils.json.optionalGet(
                            session.body,
                            "$.data.credits_used",
                        );
                        const creditsUsed =
                            typeof reported === "string" && reported !== ""
                                ? Number(reported)
                                : typeof reported === "number"
                                ? reported
                                : Number.NaN;
                        const seconds = utils.json.optionalGet(
                            session.body,
                            "$.data.duration",
                        );
                        const steps = utils.json.optionalGet(
                            session.body,
                            "$.data.steps",
                        );
                        const sessionStatus = utils.json.optionalGet(
                            session.body,
                            "$.data.status",
                        );
                        if (
                            isRead && typeof sessionStatus === "string" &&
                            sessionStatus !== "running" &&
                            Number.isFinite(creditsUsed) && creditsUsed >= 0 &&
                            typeof seconds === "number" &&
                            Number.isFinite(seconds) && seconds >= 0
                        ) {
                            receipt = {
                                credits: creditsUsed,
                                seconds,
                                steps: typeof steps === "number" &&
                                        Number.isFinite(steps) && steps >= 0
                                    ? steps
                                    : 0,
                            };
                        } else {
                            last = isRead
                                ? "the receipt was not final"
                                : "the receipt answered " +
                                    String(session.status);
                        }
                    }
                    if (receipt !== undefined) {
                        return {
                            kind: "COMPLETED",
                            httpStatus: 200,
                            output: {
                                status,
                                result: answer ?? {
                                    status: "error",
                                    result: reason,
                                    error: reason,
                                },
                                browser_seconds: receipt.seconds,
                                billed_steps: receipt.steps,
                                credits_used: receipt.credits,
                            },
                        };
                    }
                } catch (error) {
                    last = String(error);
                }
            }
            logger.warn("anchor stop could not settle", { isEnded, last });
            return {
                kind: "UNRESOLVED",
                reason: "Anchor session " + sessionId +
                    (isEnded
                        ? " ended, but its receipt was not read ("
                        : " not confirmed ended (") +
                    last + ")",
                // A confirmed end is kept for whoever reconciles (WHOLE-STATE:
                // the full next state), so a later stop only reads the
                // receipt.
                ...(isEnded
                    ? {
                        state: {
                            ...(workflowId !== undefined
                                ? { externalRunId: workflowId }
                                : {}),
                            ...(state.stage !== undefined
                                ? { stage: state.stage }
                                : {}),
                            data: { ...state.data, sessionId, ended: true },
                        },
                    }
                    : {}),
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
                        "charged by the second",
                    consumes: { credit: "default", amount: 0.05 / 3600 },
                },
            },
        },
        /** The caller's step ceiling plus the one extra step Anchor
         *  counts, and the full 15 minute session cap the lifecycle sets:
         *  the most the three lines can come to. Data transfer, which the
         *  receipt bills at 0.2 credit per GB, is not in it. */
        estimate: ({ data }) => ({
            counts: {
                ai_step: data.input.body.max_steps + 1,
                browser_time: 900,
            },
        }),
        /** Steps the ended session billed and seconds it ran. */
        evidence: ({ data, utils }) => ({
            counts: {
                ai_step:
                    utils.json.optionalNum(data.output, "$.billed_steps") ??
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
