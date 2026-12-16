import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import {
    zValyuDeepResearchStatusPathParams,
    zValyuDeepResearchStatusQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/deepresearch/tasks/{id}/status — Get DeepResearch Status */
export default defineEndpoint({
    meta: {
        displayName: "Get DeepResearch Status",
        summary:
            "Read a DeepResearch task's status, report, deliverables, or historical version.",
        description:
            "Retrieve the current status, progress, report output, sources, " +
            "deliverables, version metadata, and cost provenance of a " +
            "DeepResearch task by ID. Pass queryParams.version to read a " +
            "specific historical version after editing. Free — reading task " +
            "status does not consume credits.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-status",
        categories: ["agents"],
        notes: [
            "Free read: overrides provider billing consolidation so the " +
            "task's cost fields stay in the output as provenance without " +
            "re-billing.",
            "Only the task owner can read non-head versions via ?version=N.",
        ],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/status",
    request: { method: "GET", path: "/v1/deepresearch/tasks/{id}/status" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchStatusPathParams,
            queryParams: zValyuDeepResearchStatusQueryParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
