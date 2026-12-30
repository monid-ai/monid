import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxResearchBody } from "./schema/inputs.ts";

/**
 * Telnyx /web_search/research: a question in, a synthesized answer with
 * numbered citations out.
 *
 * ASYNC (design D10/D21, the kling and firecrawl pattern). The vendor
 * offers two modes: synchronous, which holds the HTTP connection open for
 * up to 120 s while the pipeline searches and reads, and background,
 * which returns a `task_id` at once for polling. The connector always
 * uses background mode: `lifecycle.start` submits with `background: true`
 * and `lifecycle.poll` reads `GET {request.url}/{task_id}` until the task
 * is `completed` or `failed`. No run holds a 120 s connection, a deep
 * research is bounded by `runMs` instead of one HTTP timeout, and a
 * network blip mid-research costs one poll tick instead of the whole
 * (billed) answer. The lifecycle lives on this endpoint, never on the
 * provider, because a provider-level `start` would replace the
 * declarative execution of the synchronous Telnyx endpoints.
 *
 * NO PUBLIC POLL ENDPOINT. Firecrawl exposes its job reader
 * (`firecrawl#crawl/{id}`) because a completed crawl is paginated and the
 * caller needs the reader to fetch the rest. A completed Telnyx research
 * task is not paginated: the poll response IS the whole answer, so the
 * run's output already holds everything the reader could return. Task
 * ids are also ephemeral (Telnyx purges them; an expired id answers 404),
 * so a public reader would mostly hand callers 404s.
 *
 * BILLING: per request, the rate selected by `research_effort`: lite
 * $0.012, standard $0.05, deep $0.10, supplied by Telnyx on 2026-12-09
 * and not yet in the pricing API or on the product page. Kinds stay plain (D19, no
 * TIERED kind): three PER_UNIT `RESULT` lines, one per effort, and the
 * estimate and evidence fns put a count of 1 on the line the request
 * selects. `research_effort` is REQUIRED at the binding: it is a price
 * selector and the vendor does not document which effort an omitted
 * value runs at, so the estimate must not guess (D25). Only a completed
 * task with an answer settles as a success; a failed task, an expired
 * task id, or a rejected submit settles as an error and bills nothing.
 *
 * NO STOP: Telnyx exposes no cancel for a research task, and we do not
 * advertise what we cannot honor.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Web Research",
        summary: "Research a question across many web sources and get a " +
            "synthesized answer with numbered citations.",
        description: "Hand over a whole research question: the pipeline " +
            "runs several web searches, reads the sources, and returns " +
            "one synthesized `answer` plus the `citations` it drew on " +
            "(each with url, title, and usually a snippet). Claims in the " +
            "answer carry markers such as `[[1, 2]]`, which are 1-based " +
            "indexes into `citations`, so each statement can be traced to " +
            "its source. `research_effort` is required and selects both " +
            "depth and price: `lite` (fastest), `standard`, or `deep` " +
            "(most thorough). `max_sources` caps how many sources " +
            "are used. Runs asynchronously and typically completes in " +
            "tens of seconds, longer at `deep`. Use `telnyx#web_search` " +
            "instead when you only need ranked links and snippets to read " +
            "yourself, and `telnyx#web_search/contents` when you already " +
            "know which pages you need in full.",
        docsUrl: "https://developers.telnyx.com/docs/web-search/research",
        categories: ["agents", "web-search"],
        notes: [
            "Research runs as a background task that the run polls to " +
            "completion; there is no cancel, so an abandoned run's task " +
            "still finishes upstream.",
            "Citation markers like `[[1, 2]]` are 1-based: `[[1]]` is " +
            "`citations[0]`.",
            "The completed output keeps the task envelope: `task_id`, " +
            "`status` (`completed`), and `error` (null) sit beside " +
            "`answer` and `citations`.",
            "A failed research task settles as an error and bills " +
            "nothing.",
        ],
    },
    request: { method: "POST", path: "/web_search/research" },
    input: {
        schema: {
            // `background` is the connector's call, not the caller's (the
            // lifecycle always sets it); `research_effort` selects the
            // price and has no documented default, so the caller states
            // it (D25).
            body: zTelnyxResearchBody.omit({ background: true }).required({
                research_effort: true,
            }),
        },
    },
    // quick submit and poll calls; the vendor's sync mode caps a research
    // at 120 s, and background `deep` runs get generous headroom over that
    timeouts: { requestMs: 30_000, runMs: 600_000, pollMs: 5_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            // A submit lost in transit, or a 2xx without a task id, may
            // still have created a billed task. There is no idempotency
            // key, so answer it here as a 502: a thrown transport failure
            // is retriable, and a retry could pay twice.
            const unusable = (providerStatus?: number) => ({
                kind: "COMPLETED" as const,
                httpStatus: 502,
                ...(providerStatus === undefined
                    ? {}
                    : { providerHttpStatus: providerStatus }),
                output: {
                    error: {
                        message: "Telnyx did not return a research task",
                    },
                },
            });
            const res = await utils.request({
                body: utils.json.merge(data.input.body ?? {}, {
                    background: true,
                }),
            }).catch((error) => {
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (res === undefined) {
                logger.error("telnyx research submit got no answer", {});
                return unusable();
            }
            if (res.status < 200 || res.status >= 300) {
                // validation 400, gateway 401, upstream 502/504: no task
                // was created, nothing bills. DATA, not an exception.
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const taskId = utils.json.optionalGet(res.body, "$.data.task_id");
            if (typeof taskId !== "string" || taskId === "") {
                logger.error("telnyx research submit returned no task_id", {
                    status: res.status,
                });
                return unusable(res.status);
            }
            const status = utils.json.optionalGet(res.body, "$.data.status");
            logger.debug("telnyx research task submitted", { taskId });
            return {
                kind: "RUNNING",
                state: {
                    externalRunId: taskId,
                    ...(typeof status === "string" ? { stage: status } : {}),
                },
            };
        },
        poll: async ({ data, utils, logger }) => {
            const taskId = data.lifecycle.state.externalRunId;
            if (taskId === undefined) {
                throw Object.assign(
                    new Error("telnyx research poll without externalRunId"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                url: data.request.url + "/" + encodeURIComponent(taskId),
            }).catch((error) => {
                // A read lost in transit: the accepted task keeps running,
                // and a throw here would end the run without its answer.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (
                res === undefined || res.status >= 500 ||
                [408, 425, 429].includes(res.status)
            ) {
                // OUR status read failed, not the task: it is very likely
                // still running upstream. Keep the run alive and back off;
                // runMs bounds it.
                logger.warn("telnyx research status read transient", {
                    taskId,
                    status: res?.status ?? 0,
                });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                // 404: the task id is unknown or already purged, which
                // Telnyx documents as final ("start a new research
                // request"). 401: the key stopped working. Both settle as
                // errors, zero-billed.
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const task = utils.json.optionalGet(res.body, "$.data");
            const status = utils.json.optionalGet(res.body, "$.data.status");
            if (status === "failed") {
                const reason = utils.json.optionalGet(
                    res.body,
                    "$.data.error",
                );
                logger.warn("telnyx research task failed", { taskId });
                // OURS synthesized, THEIRS the real 2xx (design D12). The
                // service's own `{error: {message, details}}` envelope, so
                // the provider fromError digests it like any other error.
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            message: typeof reason === "string" &&
                                    reason !== ""
                                ? reason
                                : "Telnyx research task failed",
                            details: task ?? null,
                        },
                    },
                };
            }
            if (status !== "completed") {
                // pending | running, or a status we do not know: still in
                // flight, never a success
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: taskId,
                        ...(typeof status === "string"
                            ? { stage: status }
                            : {}),
                    },
                };
            }
            const answer = utils.json.optionalGet(res.body, "$.data.answer");
            if (typeof answer !== "string" || answer === "") {
                logger.warn("telnyx research completed without an answer", {
                    taskId,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            message: "Telnyx research task completed " +
                                "without an answer",
                            details: task ?? null,
                        },
                    },
                };
            }
            return { kind: "COMPLETED", httpStatus: 200, output: res.body };
        },
        // no stop: Telnyx exposes no cancel for a research task
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                lite: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "lite research answers",
                    description: "one completed research at " +
                        "`research_effort: lite`",
                    consumes: {
                        credit: "default",
                        amount: 0.012,
                    },
                },
                standard: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "standard research answers",
                    description: "one completed research at " +
                        "`research_effort: standard`",
                    consumes: {
                        credit: "default",
                        amount: 0.05,
                    },
                },
                deep: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "deep research answers",
                    description: "one completed research at " +
                        "`research_effort: deep`",
                    consumes: {
                        credit: "default",
                        amount: 0.10,
                    },
                },
            },
        },
        /** One answer on the line `research_effort` selects. */
        estimate: ({ data }) => ({
            counts: { [data.input.body.research_effort]: 1 },
        }),
        /** Success settles only after the poll saw `completed` with a
         *  non-empty answer, so a success IS one answer, keyed from the
         *  REQUEST's effort (the response does not echo it). */
        evidence: ({ data }) => ({
            counts: { [data.input.body.research_effort]: 1 },
        }),
    },
});
