import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchDeletePathParams } from "./schema/inputs.ts";

/** DELETE /v1/deepresearch/tasks/{id}/delete — Delete DeepResearch Task */
export default defineEndpoint({
    meta: {
        displayName: "Delete DeepResearch Task",
        summary:
            "Permanently delete a completed, failed, or cancelled DeepResearch task.",
        description:
            "Permanently remove a DeepResearch task and its stored output, " +
            "sources, PDF, and generated images. Running or queued tasks " +
            "must be cancelled before deletion.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-delete",
        categories: ["agents"],
        notes: [
            "Running or queued tasks cannot be deleted until cancelled " +
            "(HTTP 400).",
        ],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/delete",
    request: { method: "DELETE", path: "/v1/deepresearch/tasks/{id}/delete" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchDeletePathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
