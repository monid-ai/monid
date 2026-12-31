import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkupResearchBody } from "./schema/inputs.ts";

/**
 * Linkup /research — a research agent, one upstream task:
 *
 *   create  POST /research       -> 200 { id, status: "pending", ... }
 *   status  GET  /research/{id}  -> 200 { status: pending | processing |
 *                                         completed | failed, output, error }
 *
 * The provider's start creates the task (it is the one start of all three
 * endpoints); the poll below reads it. The status read is not an endpoint of
 * its own, nor is Linkup's task list: both answer for every caller's tasks
 * on Monid's one organization.
 *
 * SELECTED-PRICE billing, like /search: one line per `reasoningDepth`.
 * Linkup charges the task when it is CREATED, so the hold is the whole
 * price. A completed task bills it, one that found nothing included. A task
 * that fails, or outlives `runMs`, costs the caller nothing and Monid the
 * task. No `lifecycle.stop`: Linkup has no cancel call.
 */
export default defineEndpoint({
    meta: {
        displayName: "Research",
        summary: "Research a hard question across the web into a cited " +
            "report or JSON.",
        description: "An agent searches many sources in parallel, follows " +
            "leads, cross-checks claims and writes the result with inline " +
            "citations and a source list. Four reasoning depths set how much " +
            "it reads, three modes set the shape: a precise answer, a report " +
            "on one subject or a broad multi-topic report. Supports domain " +
            "include and exclude lists, a date range and output in your own " +
            "JSON Schema. Takes about 2 to 20 minutes, longer at deeper " +
            "settings. Suited for due diligence, market and competitor " +
            "research and questions one search cannot settle. To answer a " +
            "simple question in seconds, use linkup#search with outputType " +
            "'sourcedAnswer'.",
        docsUrl:
            "https://docs.linkup.so/pages/documentation/endpoints/research/post",
        categories: ["web-search"],
        notes: [
            "Per task: $0.25 at reasoningDepth 'S', $0.50 at 'M', $1.50 at " +
            "'L' (the default) and $2.50 at 'XL'. A task that finds nothing " +
            "says so and is still charged. Failed tasks are free.",
        ],
    },
    request: { method: "POST", path: "/research" },
    input: {
        schema: {
            // Linkup's documented defaults, applied at the binding (D25);
            // reasoningDepth is the price selector the estimate reads.
            body: zLinkupResearchBody.extend({
                outputType: zLinkupResearchBody.shape.outputType.unwrap()
                    .default("sourcedAnswer"),
                reasoningDepth: zLinkupResearchBody.shape.reasoningDepth
                    .unwrap().default("L"),
            }),
        },
    },
    /** Linkup documents 10-20 minutes at XL and asks for a read every
     *  5-10 s. */
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 10_000 },
    lifecycle: {
        /**
         * One status read. The task is already paid for, so a read that a
         * later one can fix (lost in transit, 408, 425, 429, 5xx) waits 30 s
         * and reads again; that also thins the reads when several tasks run.
         * Any other non-2xx (401, 403, 404) is Monid's fault, not the
         * caller's: the neutral 502 of the provider's start. An unknown
         * status keeps waiting, bounded by `runMs`.
         */
        poll: async ({ data, utils, logger }) => {
            const taskId = data.lifecycle.state.externalRunId;
            if (taskId === undefined) {
                throw Object.assign(
                    new Error("linkup poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            // Linkup charged the task; a run that ends unpaid leaves the
            // price in the log only.
            const task = {
                taskId,
                reasoningDepth: data.input.body.reasoningDepth,
            };
            const read = await utils.http({
                method: "GET",
                url: data.request.url + "/" + encodeURIComponent(taskId),
            }).catch((error) => {
                // Only a read that failed in transit: the task goes on.
                if (error?.retriable !== true) throw error;
                // The transport wraps fetch's error, which can hold the real
                // reason (reset, DNS) one cause deeper.
                const cause = error.cause ?? error;
                const texts = [cause.message, cause.cause?.message];
                return {
                    lost: {
                        name: String(cause.name),
                        // fetch quotes a malformed header: never log the key
                        message: texts.filter((text) =>
                            typeof text === "string"
                        )
                            .join(": ").replace(
                                /Bearer [\s\S]*/,
                                "Bearer [redacted]",
                            ),
                        timedOut: ["AbortError", "TimeoutError"].includes(
                            cause.name,
                        ),
                    },
                };
            });
            const res = "lost" in read ? undefined : read;
            if (
                res === undefined || res.status === 408 ||
                res.status === 425 || res.status === 429 || res.status >= 500
            ) {
                logger.warn("linkup status read failed, reading again", {
                    taskId,
                    status: res?.status ?? 0,
                    ...("lost" in read ? { error: read.lost } : {}),
                });
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                logger.error(
                    "Linkup refused the status read of a paid task",
                    { ...task, status: res.status, error: res.body },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        code: "PROVIDER_UNAVAILABLE",
                        message: "The provider could not run this call " +
                            "right now. You were not charged; try again " +
                            "later.",
                    },
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (status === "failed") {
                logger.warn(
                    "linkup research task failed: the caller is not " +
                        "charged, Monid is",
                    task,
                );
                const reason = utils.json.optionalGet(res.body, "$.error");
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: res.status,
                    output: {
                        code: "RESEARCH_FAILED",
                        message: typeof reason === "string" && reason !== ""
                            ? reason
                            : "The research task failed.",
                    },
                };
            }
            if (status !== "completed") return { kind: "RUNNING" };
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
    usage: {
        /** Linkup's published card, captured 2026-12-23
         *  (https://docs.linkup.so/pages/documentation/platform/pricing). */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                research_s: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.25 },
                    label: "research S",
                    description: "one task at reasoningDepth 'S'",
                },
                research_m: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.5 },
                    label: "research M",
                    description: "one task at reasoningDepth 'M'",
                },
                research_l: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1.5 },
                    label: "research L",
                    description: "one task at reasoningDepth 'L'",
                },
                research_xl: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 2.5 },
                    label: "research XL",
                    description: "one task at reasoningDepth 'XL'",
                },
            },
        },
        /** One task, priced by the request's `reasoningDepth`. */
        estimate: ({ data }) => ({
            counts: {
                ["research_" + data.input.body.reasoningDepth.toLowerCase()]: 1,
            },
        }),
        /** A completed task is one billed task — keyed from the request, so
         *  byte-identical to the estimate. */
        evidence: ({ data }) => ({
            counts: {
                ["research_" + data.input.body.reasoningDepth.toLowerCase()]: 1,
            },
        }),
    },
    output: {
        /** The task without its `id`: no endpoint takes it. */
        fromResponse: ({ data, utils }) =>
            utils.json.pluck(data.output, "$.id").rest,
    },
});
