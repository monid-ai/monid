import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchCancelPathParams } from "./schema/inputs.ts";

/** POST /v1/deepresearch/tasks/{id}/cancel — Cancel DeepResearch Task */
export default defineEndpoint({
    meta: {
        displayName: "Cancel DeepResearch Task",
        summary:
            "Cancel a running, queued, awaiting_input, or paused DeepResearch task.",
        description:
            "Cancel an in-flight DeepResearch task. Completed, failed, or " +
            "already cancelled tasks return HTTP 409. The cancel request " +
            "itself is free; any running-task cancellation fee (full mode " +
            "base price) is settled on the task run.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-cancel",
        categories: ["agents"],
        notes: [
            "Cancelling a queued or paused task is free; cancelling a " +
            "running or awaiting_input task bills the task's mode base price " +
            "when the task run settles.",
        ],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/cancel",
    request: { method: "POST", path: "/v1/deepresearch/tasks/{id}/cancel" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchCancelPathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
