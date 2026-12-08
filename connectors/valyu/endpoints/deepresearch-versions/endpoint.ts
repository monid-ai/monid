import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchVersionsPathParams } from "./schema/inputs.ts";

/** GET /v1/deepresearch/tasks/{id}/versions — List DeepResearch Versions */
export default defineEndpoint({
    meta: {
        displayName: "List DeepResearch Versions",
        summary:
            "List all versions and the current head of a DeepResearch task.",
        description:
            "Retrieve the complete immutable version history (original, " +
            "edit, and restore versions) along with the current head version " +
            "number for a DeepResearch task. Use Get DeepResearch Status " +
            "with queryParams.version to read any version's full output. " +
            "Only the task owner can list versions.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-versions-list",
        categories: ["agents"],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/versions",
    request: { method: "GET", path: "/v1/deepresearch/tasks/{id}/versions" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchVersionsPathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
