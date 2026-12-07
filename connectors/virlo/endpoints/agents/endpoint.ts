import { defineEndpoint, type Json, Unit, UsageModelKind } from "@shared/core";
import { zAgentRunBody, zNoQuery } from "./schema/inputs.ts";

/**
 * POST /v1/agents as ONE paid job: create a one-time Content Research
 * Agent, wait for its run to settle, and hand back the report and the top
 * videos in the same run.
 *
 * Why a job and not the vendor's agent surface: Monid calls Virlo with one
 * shared key, so every agent lands in one vendor account. A one-time agent
 * is charged once, at creation, and nothing keeps running or billing after
 * it, so it needs no owner. Recurring agents, and the routes that list or
 * edit agents, would read and charge the shared account across callers and
 * are not bound.
 *
 * PROTOCOL: start POSTs (always `is_recurring: false`) and parks on the
 * agent id; poll reads `GET /v1/agents/{id}` (free) until `finalized:
 * true`, then reads the summary and the top videos (both free) and
 * completes with `{ data: { agent, summary, videos, videos_total } }`.
 *
 * BILLING: Virlo charges 50 credits when the agent is created, plus 100
 * when `data_intelligence_enabled` is on. A run whose collection FAILED
 * settles as a synthesized 500 and bills nothing. A stop (timeout or
 * cancel) after creation hands back what the agent holds so far, marked
 * `partial: true`, and bills the run: the vendor charge already happened.
 * A status lookup that fails after creation (408, 429, 5xx, and also 401,
 * 403 or 404) never settles the run at zero: the run stays alive, and if
 * the agent is still unreadable at stop, the stop is UNRESOLVED.
 */
export default defineEndpoint({
    meta: {
        displayName: "Short-Form Video Research Agent",
        summary: "Research a topic across TikTok, Shorts and Reels: " +
            "collects matching videos and returns a report and the top " +
            "videos.",
        description: "Runs a one-time Virlo Content Research Agent: from " +
            "a plain-language intent and keywords it collects fresh " +
            "matching videos from TikTok, YouTube Shorts and Instagram " +
            "Reels, filters out what is off topic and analyzes the set. " +
            "Returns the agent's summary (headline counts, top creators, " +
            "trend themes and the AI analysis of what is working) and the " +
            "50 most-viewed videos it collected, each with URL, creator, " +
            "counts and Virality Score. With `data_intelligence_enabled` " +
            "each video also gets Virlo's AI breakdown (hook, format, " +
            "topics, sentiment, brand safety). Suited to fresh research on " +
            "a niche; to search videos Virlo already holds, instantly, use " +
            "virlo#v1/search/videos. Runs usually take about 8 minutes, " +
            "most within 20.",
        docsUrl: "https://dev.virlo.ai/docs/agents#create-agent",
        notes: [
            "50 credits per run, plus 100 with `data_intelligence_enabled` " +
            "(150 in all).",
            "A run whose collection fails is not charged.",
            "One-time only: nothing keeps running or billing after the run.",
        ],
    },
    request: { method: "POST", path: "/v1/agents" },
    input: {
        schema: { body: zAgentRunBody, queryParams: zNoQuery },
        /** Always a one-time agent (see the doc comment). */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                is_recurring: false,
            }),
        }),
    },
    timeouts: { requestMs: 60_000, runMs: 3_600_000, pollMs: 30_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                // 400 bad input, 402 out of credits, 429: data, unbilled.
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const id = utils.json.optionalGet(res.body, "$.data.id");
            if (typeof id !== "string" || id === "") {
                throw new Error("Virlo did not return an agent id");
            }
            logger.info("virlo agent created", { id });
            return { kind: "RUNNING", state: { externalRunId: id } };
        },
        poll: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("virlo poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const base = data.request.url + "/" + encodeURIComponent(id);
            const transient = (status: number) =>
                status === 408 || status === 429 || status >= 500;
            const agent = await utils.http({ method: "GET", url: base });
            if (transient(agent.status)) {
                // the status LOOKUP failed, not the run: keep waiting
                logger.warn("virlo agent lookup transient", {
                    id,
                    status: agent.status,
                });
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            if (agent.status < 200 || agent.status >= 300) {
                // Any other non-2xx (401, 403, 404) after creation: Virlo has
                // already charged the run, so it must not settle at zero.
                // Keep the run alive on a slower poll; if the lookup never
                // recovers, the run budget ends in stop, which reads the
                // agent again and returns UNRESOLVED for reconciliation.
                logger.warn("virlo agent lookup refused after creation", {
                    id,
                    status: agent.status,
                });
                return { kind: "RUNNING", pollAfterMs: 120_000 };
            }
            if (
                utils.json.optionalGet(agent.body, "$.data.finalized") !== true
            ) {
                return { kind: "RUNNING" };
            }
            const runStatus = utils.json.optionalGet(
                agent.body,
                "$.data.latest_run.status",
            );
            if (runStatus === "failed") {
                const reason = utils.json.optionalGet(
                    agent.body,
                    "$.data.latest_run.error_message",
                );
                logger.warn("virlo agent run failed", { id });
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        error: {
                            code: "agent_run_failed",
                            message: typeof reason === "string" &&
                                    reason !== ""
                                ? reason
                                : "The research agent's run failed",
                        },
                    } as Json,
                };
            }
            const summary = await utils.http({
                method: "GET",
                url: base + "/summary",
            });
            const videos = await utils.http({
                method: "GET",
                url: base + "/videos?limit=50&order_by=views&sort=desc",
            });
            if (transient(summary.status) || transient(videos.status)) {
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            const ok = (status: number) => status >= 200 && status < 300;
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    data: {
                        agent: utils.json.optionalGet(agent.body, "$.data") ??
                            null,
                        summary: ok(summary.status)
                            ? utils.json.optionalGet(summary.body, "$.data") ??
                                null
                            : null,
                        videos: ok(videos.status)
                            ? utils.json.optionalGet(
                                videos.body,
                                "$.data.videos",
                            ) ?? []
                            : [],
                        videos_total: ok(videos.status)
                            ? utils.json.optionalGet(
                                videos.body,
                                "$.data.total",
                            ) ?? null
                            : null,
                    },
                } as Json,
            };
        },
        stop: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) return;
            const base = data.request.url + "/" + encodeURIComponent(id);
            const ok = (status: number) => status >= 200 && status < 300;
            const agent = await utils.http({ method: "GET", url: base });
            if (!ok(agent.status)) {
                // The vendor charged at creation and we cannot see the run:
                // someone must reconcile before money settles.
                return {
                    kind: "UNRESOLVED",
                    reason: "virlo agent " + id + " lookup answered " +
                        String(agent.status) + " at stop",
                };
            }
            const summary = await utils.http({
                method: "GET",
                url: base + "/summary",
            });
            const videos = await utils.http({
                method: "GET",
                url: base + "/videos?limit=50&order_by=views&sort=desc",
            });
            logger.info("virlo agent stopped before it finalized", { id });
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    partial: true,
                    data: {
                        agent: utils.json.optionalGet(agent.body, "$.data") ??
                            null,
                        summary: ok(summary.status)
                            ? utils.json.optionalGet(summary.body, "$.data") ??
                                null
                            : null,
                        videos: ok(videos.status)
                            ? utils.json.optionalGet(
                                videos.body,
                                "$.data.videos",
                            ) ?? []
                            : [],
                        videos_total: ok(videos.status)
                            ? utils.json.optionalGet(
                                videos.body,
                                "$.data.total",
                            ) ?? null
                            : null,
                    },
                } as Json,
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                run: {
                    kind: UsageModelKind.PER_CALL,
                    consumes: { credit: "default", amount: 50 },
                },
                data_intelligence: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "Data Intelligence",
                    description: "100 credits when the run has " +
                        "`data_intelligence_enabled` on",
                    consumes: { credit: "default", amount: 100 },
                },
            },
        },
        /** The run, plus Data Intelligence when the caller asks for it. */
        estimate: ({ data }) => ({
            counts: {
                data_intelligence:
                    data.input.body.data_intelligence_enabled === true ? 1 : 0,
            },
        }),
        /** Data Intelligence as the created agent reports it. */
        evidence: ({ data, utils }) => ({
            counts: {
                data_intelligence: utils.json.optionalGet(
                        data.output,
                        "$.data.agent.data_intelligence_enabled",
                    ) === true
                    ? 1
                    : 0,
            },
        }),
    },
});
