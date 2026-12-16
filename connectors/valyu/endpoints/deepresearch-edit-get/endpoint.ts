import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchEditGetPathParams } from "./schema/inputs.ts";

/** GET /v1/deepresearch/tasks/{id}/edits/{edit_id} — Get DeepResearch Edit */
export default defineEndpoint({
    meta: {
        displayName: "Get DeepResearch Edit",
        summary: "Retrieve the status and full diff record of a single edit.",
        description:
            "Read the status, summary, applied line-level changes, stats, " +
            "warnings, decline details, and updated PDF link for a single " +
            "DeepResearch report or deliverable edit. Only the task owner " +
            "can read edit records.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-edit-get",
        categories: ["agents"],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/edits/{edit_id}",
    request: {
        method: "GET",
        path: "/v1/deepresearch/tasks/{id}/edits/{edit_id}",
    },
    input: {
        schema: {
            pathParams: zValyuDeepResearchEditGetPathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
