import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchEditsPathParams } from "./schema/inputs.ts";

/** GET /v1/deepresearch/tasks/{id}/edits — List DeepResearch Edits */
export default defineEndpoint({
    meta: {
        displayName: "List DeepResearch Edits",
        summary: "List all edit records submitted for a DeepResearch task.",
        description:
            "Retrieve the list of report and deliverable edit records " +
            "submitted for a completed DeepResearch task. Only the task " +
            "owner can list edits.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-edit-list",
        categories: ["agents"],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/edits",
    request: { method: "GET", path: "/v1/deepresearch/tasks/{id}/edits" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchEditsPathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
