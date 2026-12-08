import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import {
    zValyuDeepResearchUpdateBody,
    zValyuDeepResearchUpdatePathParams,
} from "./schema/inputs.ts";

/** POST /v1/deepresearch/tasks/{id}/update — Update DeepResearch Task */
export default defineEndpoint({
    meta: {
        displayName: "Update DeepResearch Task",
        summary:
            "Send a follow-up instruction to steer a running DeepResearch task.",
        description:
            "Add a follow-up instruction to a running DeepResearch task " +
            "before report writing starts so the agent can adjust focus " +
            "based on intermediate progress.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-update",
        categories: ["agents"],
        notes: [
            "Instructions are accepted only before the writing phase begins; " +
            "once writing starts, Valyu rejects updates with HTTP 400.",
        ],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/update",
    request: { method: "POST", path: "/v1/deepresearch/tasks/{id}/update" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchUpdatePathParams,
            body: zValyuDeepResearchUpdateBody,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
