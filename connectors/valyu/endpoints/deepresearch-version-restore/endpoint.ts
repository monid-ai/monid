import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchVersionRestorePathParams } from "./schema/inputs.ts";

/** POST /v1/deepresearch/tasks/{id}/versions/{n}/restore — Restore DeepResearch Version */
export default defineEndpoint({
    meta: {
        displayName: "Restore DeepResearch Version",
        summary:
            "Synchronously restore a DeepResearch task to an earlier version.",
        description:
            "Restore a completed DeepResearch task to an earlier version n " +
            "with no model call, creating a new head version equal to " +
            "version n while preserving full version history. Only the task " +
            "owner can restore versions, and only one edit or restore may " +
            "run at a time per task.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-versions-restore",
        categories: ["agents"],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/versions/{n}/restore",
    request: {
        method: "POST",
        path: "/v1/deepresearch/tasks/{id}/versions/{n}/restore",
    },
    input: {
        schema: {
            pathParams: zValyuDeepResearchVersionRestorePathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
