import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { dollarModel } from "../../usage.ts";
import { zValyuDeepResearchCreateBody } from "./schema/inputs.ts";

// Exclude fields incompatible with Monid's auto-polled lifecycle or duplicated
// by preferred knobs: webhook_url (202 webhook_secret is not surfaced after
// polling), hitl (auto-polled run cannot pause for interactive checkpoints),
// and deprecated model/input aliases.
const zModeDefault = zValyuDeepResearchCreateBody.shape.mode.unwrap()
    .default("standard");

const zFreeformArm = zValyuDeepResearchCreateBody.omit({
    workflow_id: true,
    workflow_params: true,
    workflow_version: true,
    webhook_url: true,
    hitl: true,
    model: true,
    input: true,
}).extend({ mode: zModeDefault }).required({ query: true }).strict();

const zWorkflowArm = zValyuDeepResearchCreateBody.omit({
    query: true,
    input: true,
    strategy: true,
    research_strategy: true,
    report_format: true,
    webhook_url: true,
    hitl: true,
    model: true,
}).extend({ mode: zModeDefault }).required({
    workflow_id: true,
    workflow_params: true,
}).strict();

/** POST /v1/deepresearch/tasks — Valyu DeepResearch */
export default defineEndpoint({
    meta: {
        displayName: "Valyu DeepResearch",
        summary:
            "Run an autonomous multi-step research task producing a cited report and deliverables.",
        description:
            "Delegate a research brief (or a Valyu Workflow via workflow_id " +
            "and workflow_params) to an autonomous DeepResearch agent that " +
            "plans searches across web, filings, papers, trials, patents, " +
            "and proprietary datasets, then returns a cited markdown, PDF, " +
            "or JSON-schema report plus optional CSV, Excel, PowerPoint, " +
            "Word, JSON, or HTML deliverables. Runs asynchronously and is " +
            "polled to completion; stopping the run cancels the task and " +
            "settles any incurred cancellation charge.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-create",
        categories: ["agents"],
        notes: [
            "Mode base prices (1 credit = $0.00625): instant $0.05 (8 cr), " +
            "fast $0.15625 (25 cr), standard $0.625 (100 cr, default), " +
            "heavy $3.125 (500 cr), max $15.625 (2,500 cr). Pre-run " +
            "estimate covers mode base plus extra URLs beyond 10 ($0.05 " +
            "each) and typed deliverables (xlsx/pptx/docx $0.34375, html " +
            "$0.625, extra csv/json beyond the first shared free $0.09375). " +
            "Runtime tool calls (screenshots, code_execution, browser_use, " +
            "x_search), OCR ($0.015/scanned page), and untyped string " +
            "deliverables settle from the final cost receipt.",
            "Failed tasks and cancellations while queued are free. " +
            "Cancelling a running task bills the full mode base price. " +
            "Top-level cost receipt fields are consolidated into usage.",
            "Auto-polled binding: webhook_url and hitl are rejected. " +
            "Freeform (query) and workflow (workflow_id + workflow_params) " +
            "are mutually exclusive. Combined research_strategy and " +
            "report_format must stay within 15,000 characters. Excel, " +
            "PowerPoint, and Word deliverables require tools.code_execution; " +
            "deliverables are unavailable in instant mode.",
        ],
    },
    request: { method: "POST", path: "/v1/deepresearch/tasks" },
    input: {
        schema: {
            body: z.union([zFreeformArm, zWorkflowArm]),
        },
    },
    // Recommended timeouts: instant 5m, fast 15m, standard 30m, heavy 60m,
    // max 120m (hard run caps plus concurrency queuing).
    timeouts: { requestMs: 60_000, runMs: 7_200_000, pollMs: 10_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("submitting valyu deepresearch task", {
                url: data.request.url,
            });
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const taskId = utils.json.optionalStr(
                res.body,
                "$.deepresearch_id",
            );
            if (taskId === undefined) {
                throw new Error("Valyu did not return a deepresearch_id");
            }
            const status = utils.json.optionalStr(res.body, "$.status");
            if (status === "completed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                    state: { externalRunId: taskId },
                };
            }
            const mode = utils.json.optionalStr(res.body, "$.research_mode") ??
                utils.json.optionalStr(res.body, "$.mode") ??
                (data.input.body !== undefined
                    ? utils.json.optionalStr(data.input.body, "$.mode")
                    : undefined);
            const pollAfterMs = mode === "instant"
                ? 2_000
                : mode === "fast"
                ? 5_000
                : mode === "heavy" || mode === "max"
                ? 20_000
                : 10_000;
            return {
                kind: "RUNNING",
                state: { externalRunId: taskId },
                pollAfterMs,
            };
        },
        poll: async ({ data, utils, logger }) => {
            const taskId = data.lifecycle.state.externalRunId;
            if (taskId === undefined) {
                throw Object.assign(
                    new Error(
                        "valyu deepresearch poll without externalRunId in state",
                    ),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v1/deepresearch/tasks/" + encodeURIComponent(taskId) +
                    "/status",
            });
            if (
                res.status === 408 || res.status === 429 ||
                res.status === 500 || res.status === 502 ||
                res.status === 503 || res.status === 504
            ) {
                const after = Number(res.headers["retry-after"]);
                const pollAfterMs = Number.isFinite(after) && after > 0
                    ? Math.min(Math.max(after * 1000, 1_000), 120_000)
                    : 30_000;
                logger.warn("valyu deepresearch status lookup transient", {
                    taskId,
                    status: res.status,
                    pollAfterMs,
                });
                return { kind: "RUNNING", pollAfterMs };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.optionalStr(res.body, "$.status");
            if (
                status === undefined || status === "queued" ||
                status === "running"
            ) {
                const mode = utils.json.optionalStr(
                    res.body,
                    "$.research_mode",
                ) ?? utils.json.optionalStr(res.body, "$.mode");
                const pollAfterMs = mode === "instant"
                    ? 2_000
                    : mode === "fast"
                    ? 5_000
                    : mode === "heavy" || mode === "max" ||
                            data.lifecycle.state.timing.attempts > 30
                    ? 20_000
                    : 10_000;
                return { kind: "RUNNING", pollAfterMs };
            }
            if (status === "completed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    output: res.body,
                };
            }
            if (status === "cancelled") {
                // Cancelling a running task bills the full mode price;
                // cancelling while queued is free. Settle paid cancellations
                // as 200 so the vendor's charge is never silently zeroed.
                const billed = utils.json.optionalNum(
                    res.body,
                    "$.cost_detail.total_usd",
                ) ?? utils.json.optionalNum(res.body, "$.cost");
                if (billed !== undefined && billed > 0) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: res.body,
                    };
                }
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: res.body,
                };
            }
            if (status === "awaiting_input" || status === "paused") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 409,
                    providerHttpStatus: 200,
                    output: res.body,
                };
            }
            // Failed tasks are never billed by Valyu, even if cost is nonzero.
            return {
                kind: "COMPLETED",
                httpStatus: 500,
                providerHttpStatus: 200,
                output: res.body,
            };
        },
        stop: async ({ data, utils, logger }) => {
            const taskId = data.lifecycle.state.externalRunId;
            if (taskId === undefined) {
                return {
                    kind: "UNRESOLVED",
                    reason: "no deepresearch_id in state",
                };
            }
            const cancelPath = "/v1/deepresearch/tasks/" +
                encodeURIComponent(taskId) + "/cancel";
            const statusPath = "/v1/deepresearch/tasks/" +
                encodeURIComponent(taskId) + "/status";
            const cancel = await utils.http({
                method: "POST",
                path: cancelPath,
            });
            logger.info("valyu deepresearch cancel requested", {
                taskId,
                status: cancel.status,
            });
            // 409 means the task already reached a terminal state; inspect it.
            const cancelOk = (cancel.status >= 200 && cancel.status < 300) ||
                cancel.status === 409;
            if (!cancelOk) {
                return {
                    kind: "UNRESOLVED",
                    reason: "cancel failed with HTTP " + cancel.status,
                    state: { externalRunId: taskId },
                };
            }
            for (let attempt = 0; attempt < 5; attempt++) {
                if (attempt > 0) await utils.sleep(2_000);
                const statusRes = await utils.http({
                    method: "GET",
                    path: statusPath,
                });
                if (statusRes.status < 200 || statusRes.status >= 300) continue;
                const status = utils.json.optionalStr(
                    statusRes.body,
                    "$.status",
                );
                if (status === "completed") {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: statusRes.body,
                        state: { externalRunId: taskId },
                    };
                }
                if (status === "failed") {
                    return;
                }
                if (status === "cancelled") {
                    const billed = utils.json.optionalNum(
                        statusRes.body,
                        "$.cost_detail.total_usd",
                    ) ?? utils.json.optionalNum(statusRes.body, "$.cost");
                    if (billed !== undefined && billed > 0) {
                        return {
                            kind: "COMPLETED",
                            httpStatus: 200,
                            output: statusRes.body,
                            state: { externalRunId: taskId },
                        };
                    }
                    return;
                }
            }
            return {
                kind: "UNRESOLVED",
                reason:
                    "cancel accepted but terminal billing state unconfirmed",
                state: { externalRunId: taskId },
            };
        },
    },
    usage: {
        model: dollarModel,
        // Verified 2026-12-08 against https://docs.valyu.ai/pricing
        // (1 credit = $0.00625 = 6,250,000 nanodollars). Union arms document
        // Valyu's "standard" default without Ajv materializing it.
        estimate: ({ data }) => {
            const body = data.input.body;
            const mode = body.mode ?? "standard";
            const base = mode === "instant"
                ? 50_000_000
                : mode === "fast"
                ? 156_250_000
                : mode === "heavy"
                ? 3_125_000_000
                : mode === "max"
                ? 15_625_000_000
                : 625_000_000;
            const extraUrls = Math.max(0, (body.urls?.length ?? 0) - 10) *
                50_000_000;
            let deliverablesCost = 0;
            let csvJsonCount = 0;
            for (const item of body.deliverables ?? []) {
                const kind = typeof item === "string"
                    ? item.trim().toLowerCase()
                    : item.type;
                if (kind === "xlsx" || kind === "pptx" || kind === "docx") {
                    deliverablesCost += 343_750_000;
                } else if (kind === "html") {
                    deliverablesCost += 625_000_000;
                } else if (kind === "csv" || kind === "json") {
                    csvJsonCount += 1;
                    if (csvJsonCount > 1) deliverablesCost += 93_750_000;
                }
            }
            return {
                counts: {
                    CREDIT: base + extraUrls + deliverablesCost,
                },
            };
        },
        consolidate: ({ data, utils }) => {
            const detailTotal = utils.json.optionalNum(
                data.output,
                "$.cost_detail.total_usd",
            );
            const rawTotal = utils.json.optionalNum(data.output, "$.cost");
            if (
                (detailTotal !== undefined && detailTotal < 0) ||
                (rawTotal !== undefined && rawTotal < 0)
            ) {
                throw new Error("Valyu returned a negative DeepResearch cost");
            }
            const total = detailTotal ?? rawTotal;
            const r1 = utils.json.pluck(data.output, "$.cost");
            const r2 = utils.json.pluck(r1.rest, "$.cost_credits");
            const r3 = utils.json.pluck(r2.rest, "$.cost_detail");
            const r4 = utils.json.pluck(r3.rest, "$.cost_breakdown");
            const r5 = utils.json.pluck(r4.rest, "$.cost_breakdown_credits");
            return {
                credits: { ...(total !== undefined ? { default: total } : {}) },
                output: r5.rest,
            };
        },
        evidence: ({ data, utils }) => {
            const detailTotal = utils.json.optionalNum(
                data.output,
                "$.cost_detail.total_usd",
            );
            const rawTotal = utils.json.optionalNum(data.output, "$.cost");
            if (
                (detailTotal !== undefined && detailTotal < 0) ||
                (rawTotal !== undefined && rawTotal < 0)
            ) {
                throw new Error(
                    "Valyu returned a negative DeepResearch cost",
                );
            }
            const receipt = detailTotal ?? rawTotal;
            if (receipt !== undefined) {
                return {
                    counts: { CREDIT: Math.round(receipt * 1_000_000_000) },
                };
            }
            // Fallback when receipt is absent: documented mode base price
            // plus deterministic extra URLs (>10) and completed deliverables.
            const mode = utils.json.optionalStr(
                data.output,
                "$.research_mode",
            ) ?? utils.json.optionalStr(data.output, "$.mode") ??
                (data.input.body !== undefined
                    ? utils.json.optionalStr(data.input.body, "$.mode")
                    : undefined) ??
                "standard";
            const base = mode === "instant"
                ? 50_000_000
                : mode === "fast"
                ? 156_250_000
                : mode === "heavy"
                ? 3_125_000_000
                : mode === "max"
                ? 15_625_000_000
                : 625_000_000;
            const urlsLen = data.input.body !== undefined
                ? utils.json.optionalLen(data.input.body, "$.urls") ?? 0
                : 0;
            const extraUrls = Math.max(0, urlsLen - 10) * 50_000_000;
            let deliverablesCost = 0;
            let csvJsonCount = 0;
            const deliverables = utils.json.optionalGet(
                data.output,
                "$.deliverables",
            );
            if (Array.isArray(deliverables)) {
                for (const item of deliverables) {
                    if (
                        item === null || typeof item !== "object" ||
                        Array.isArray(item)
                    ) continue;
                    if (item.status !== "completed") continue;
                    const kind = item.type;
                    if (kind === "xlsx" || kind === "pptx" || kind === "docx") {
                        deliverablesCost += 343_750_000;
                    } else if (kind === "html") {
                        deliverablesCost += 625_000_000;
                    } else if (kind === "csv" || kind === "json") {
                        csvJsonCount += 1;
                        if (csvJsonCount > 1) deliverablesCost += 93_750_000;
                    }
                }
            }
            return {
                counts: { CREDIT: base + extraUrls + deliverablesCost },
            };
        },
    },
});
