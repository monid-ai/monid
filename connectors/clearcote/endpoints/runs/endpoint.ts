import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zRunBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1/runs` — an agent run: a task in plain words, a page to start
 * on and an optional JSON Schema; Clearcote Jet works through it in a hosted
 * Clearcote browser and returns JSON.
 *
 * JOB PROTOCOL (the firecrawl#agent posture): the create answers 201
 * `{id: "bs_…", status: "queued"}`; `GET /runs/<id>` reports `queued`,
 * `running` or `waiting_for_human` until the run ends as `succeeded`,
 * `failed`, `cancelled` or `expired`; `DELETE /runs/<id>` cancels it.
 *
 * WHAT IS BILLED: exactly what ClearCote billed. A run pays for its browser
 * (traffic) and its agent (tokens) whatever the agent concluded, and the
 * final run reports the total in `costEur.total`. So:
 *   - `succeeded`, or any ended run that cost something (a `failed` run whose
 *     agent stopped with `blocked`, `needs_input`, `budget` or a schema
 *     mismatch) → 200 with the run; the caller reads `status` and
 *     `result.status`. Its steps and page are what was paid for.
 *   - an ended run that cost nothing (`expired` in the queue, never billed;
 *     a browser that never started; a refused balance) → a synthesized
 *     error, `providerHttpStatus` 200, zero usage.
 *
 * OUTPUT: the run without its `session` (the worker, traffic and recording
 * bookkeeping) and without the agent's token counts; `costEur` stays as the
 * receipt the provider `consolidate` reads.
 */
export default defineEndpoint({
    meta: {
        displayName: "ClearCote Agent Run",
        summary: "Give a browser agent a task and a page; get JSON back.",
        description: "Describe a task in plain words, give the page to " +
            "start on and, optionally, a JSON Schema for the data you want. " +
            "A browser agent (Clearcote Jet) does it step by step in a " +
            "hosted anti-detect Chrome with a residential proxy: it clicks, " +
            "types, selects, scrolls and reads, then returns the data " +
            "checked against your schema, the final page as Markdown, and " +
            "every step it took. Use it for tasks that need a real " +
            "browser: searching a site, filling a form, going through " +
            "several pages to find a value. Set `maxGb`, the traffic " +
            "ceiling that bounds the price. Runs take seconds to minutes " +
            "and are polled until they end.",
        docsUrl: "https://www.clearcotelabs.com/docs/runs",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/runs" },
    input: { schema: { body: zRunBody } },
    // A run stops after `timeoutSec` (at most 900 s, the default) and may
    // wait up to 300 s in the queue first; 21 minutes covers both.
    timeouts: { requestMs: 30_000, runMs: 1_260_000, pollMs: 5_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("creating clearcote run", { url: data.request.url });
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                // 400 invalid options, 401 bad key, 402 balance, 403
                // suspended, 429 rate or concurrency limit, 503 no capacity:
                // DATA, zero-billed by the engine.
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const id = utils.json.optionalGet(res.body, "$.id");
            if (typeof id !== "string" || id === "") {
                throw new Error("ClearCote did not return a run id");
            }
            return { kind: "RUNNING", state: { externalRunId: id } };
        },
        poll: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("clearcote poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                url: data.request.url + "/" + encodeURIComponent(id),
            });
            if (
                res.status === 429 || res.status === 500 ||
                res.status === 502 || res.status === 503 ||
                res.status === 504
            ) {
                // The LOOKUP failed, not the run, which keeps going (and
                // keeps costing): stay RUNNING and back off. Bounded by runMs.
                logger.warn("clearcote run lookup transient", {
                    id,
                    status: res.status,
                });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const get = (path: string) =>
                utils.json.optionalGet(res.body, path);
            const status = get("$.status");
            if (
                status === undefined || status === "queued" ||
                status === "running" || status === "waiting_for_human"
            ) {
                return { kind: "RUNNING" };
            }
            const r = get("$.result");
            const result = r !== null && typeof r === "object"
                ? {
                    status: get("$.result.status") ?? null,
                    detail: get("$.result.detail") ?? null,
                    url: get("$.result.url") ?? null,
                    title: get("$.result.title") ?? null,
                    output: get("$.result.output") ?? null,
                    outputError: get("$.result.outputError") ?? null,
                    markdown: get("$.result.markdown") ?? null,
                    steps: get("$.result.steps") ?? [],
                    elapsedMs: get("$.result.elapsedMs") ?? null,
                }
                : null;
            const run = {
                id,
                status,
                task: get("$.task") ?? null,
                url: get("$.url") ?? null,
                createdAt: get("$.createdAt") ?? null,
                startedAt: get("$.startedAt") ?? null,
                endedAt: get("$.endedAt") ?? null,
                endReason: get("$.session.endReason") ?? null,
                result,
                costEur: get("$.costEur") ?? null,
            };
            const total = utils.json.optionalNum(res.body, "$.costEur.total") ??
                0;
            if (status === "succeeded" || total > 0) {
                return { kind: "COMPLETED", httpStatus: 200, output: run };
            }
            // Ended and never billed: an error the engine zero-bills, with
            // our status and their 200 kept (design D12).
            const detail = get("$.result.detail");
            return {
                kind: "COMPLETED",
                httpStatus: status === "expired" ? 504 : 502,
                providerHttpStatus: 200,
                output: {
                    error: status === "expired"
                        ? "No ClearCote browser picked the run up in time " +
                            "(5 minutes). It was not billed; try again."
                        : typeof detail === "string" && detail !== ""
                        ? detail
                        : "The run ended as " + String(status) +
                            (run.endReason ? " (" + run.endReason + ")" : "") +
                            " without being billed.",
                    code: String(status).toUpperCase(),
                    run,
                },
            };
        },
        stop: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) return;
            const res = await utils.http({
                method: "DELETE",
                url: data.request.url + "/" + encodeURIComponent(id),
            });
            if (res.status < 200 || res.status >= 300) {
                // best effort: a run that already ended has nothing to stop
                logger.warn("clearcote run cancel failed (ignored)", {
                    id,
                    status: res.status,
                });
            }
        },
    },
    usage: {
        /** ClearCote prices a run per GB of traffic plus per million agent
         *  tokens, both snapshotted per run and reported together as
         *  `costEur.total`. That total IS the quantity, metered in
         *  micro-euros (one-for-one with the receipt the provider
         *  `consolidate` claims, so the two agree by construction). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "micro-euros",
            description: "the run's cost as ClearCote reports it: browser " +
                "traffic (EUR 1 per GB) plus the agent's model tokens",
            consumes: { credit: "default", amount: 1 },
        },
        /** The ceiling: `maxGb` of traffic at EUR 1/GB, plus EUR 0.0005 a
         *  step for the agent (a finished task averages about EUR 0.001 of
         *  tokens over 10-20 steps), up to `maxSteps` (default 40). */
        estimate: ({ data }) => ({
            counts: {
                "CREDIT": Math.round(
                    data.input.body.maxGb * 1_000_000 +
                        (data.input.body.maxSteps ?? 40) * 500,
                ),
            },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                "CREDIT": Math.round(
                    (utils.json.optionalNum(data.output, "$.costEur.total") ??
                        0) * 1_000_000,
                ),
            },
        }),
    },
});
