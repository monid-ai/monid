import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import {
    zValyuDeepResearchEditBody,
    zValyuDeepResearchEditPathParams,
} from "./schema/inputs.ts";

/** POST /v1/deepresearch/tasks/{id}/edit — Edit DeepResearch Report */
export default defineEndpoint({
    meta: {
        displayName: "Edit DeepResearch Report",
        summary:
            "Apply a targeted natural-language edit to a completed DeepResearch report or deliverable.",
        description:
            "Submit a targeted natural-language revision to a completed " +
            "DeepResearch markdown report or one of its generated " +
            "deliverables, optionally scoped to a section or highlighted " +
            "passage. Exact replacements preserve untouched text, and new " +
            "citations only reference sources the task already gathered. " +
            "If the edit finishes inline within wait_seconds it returns " +
            "immediately; otherwise it polls GET /edits/{edit_id} until " +
            "status is applied, declined, or failed.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-edit-create",
        categories: ["agents"],
        notes: [
            "Only completed markdown reports (editable: true) support editing; " +
            "only one edit or restore may run at a time per task (409 " +
            "edit.in_progress).",
            "Content-level refusals (such as edit.out_of_evidence or " +
            "edit.rewrite_requested) finish with HTTP 200 and status: " +
            "declined alongside decline.code and decline.suggestion.",
            "focus.start_char and focus.end_char must be supplied together " +
            "with end_char > start_char; mismatched or ambiguous focuses " +
            "return HTTP 422.",
        ],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/edit",
    request: { method: "POST", path: "/v1/deepresearch/tasks/{id}/edit" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchEditPathParams,
            body: zValyuDeepResearchEditBody,
        },
    },
    timeouts: { requestMs: 45_000, runMs: 300_000, pollMs: 3_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("submitting valyu deepresearch edit", {
                url: data.request.url,
            });
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":edit",
                },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.optionalStr(res.body, "$.status");
            if (status === "running" || res.status === 202) {
                const editId = utils.json.optionalStr(res.body, "$.edit_id");
                if (editId === undefined) {
                    throw new Error("Valyu did not return an edit_id");
                }
                const retry = utils.json.optionalNum(
                    res.body,
                    "$.retry_after_seconds",
                );
                const pollAfterMs = retry !== undefined && retry > 0
                    ? Math.min(
                        Math.max(Math.round(retry * 1000), 1_000),
                        30_000,
                    )
                    : 3_000;
                return {
                    kind: "RUNNING",
                    state: { externalRunId: editId },
                    pollAfterMs,
                };
            }
            if (status === "failed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
        poll: async ({ data, utils, logger }) => {
            const editId = data.lifecycle.state.externalRunId;
            const taskId = data.input.pathParams?.id;
            if (editId === undefined || taskId === undefined) {
                throw Object.assign(
                    new Error(
                        "valyu deepresearch edit poll missing edit_id or task id",
                    ),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v1/deepresearch/tasks/" + encodeURIComponent(taskId) +
                    "/edits/" + encodeURIComponent(editId),
            });
            if (
                res.status === 408 || res.status === 429 ||
                res.status === 500 || res.status === 502 ||
                res.status === 503 || res.status === 504
            ) {
                const after = Number(res.headers["retry-after"]);
                const pollAfterMs = Number.isFinite(after) && after > 0
                    ? Math.min(Math.max(after * 1000, 1_000), 60_000)
                    : 10_000;
                logger.warn("valyu deepresearch edit lookup transient", {
                    taskId,
                    editId,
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
            if (status === undefined || status === "running") {
                const retry = utils.json.optionalNum(
                    res.body,
                    "$.retry_after_seconds",
                );
                const pollAfterMs = retry !== undefined && retry > 0
                    ? Math.min(
                        Math.max(Math.round(retry * 1000), 1_000),
                        30_000,
                    )
                    : 3_000;
                return { kind: "RUNNING", pollAfterMs };
            }
            if (status === "failed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: res.body,
            };
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
