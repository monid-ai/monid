import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import {
    zValyuDeepResearchPublicBody,
    zValyuDeepResearchPublicPathParams,
} from "./schema/inputs.ts";

/** POST /v1/deepresearch/tasks/{id}/public — Toggle DeepResearch Public Access */
export default defineEndpoint({
    meta: {
        displayName: "Toggle DeepResearch Public Access",
        summary: "Toggle public share-link visibility for a DeepResearch task.",
        description:
            "Set a DeepResearch task's public flag to true to make results " +
            "accessible via a public link without authentication, or false " +
            "to revert to private access. Independent of per-recipient " +
            "sharing.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-public",
        categories: ["agents"],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/public",
    request: { method: "POST", path: "/v1/deepresearch/tasks/{id}/public" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchPublicPathParams,
            body: zValyuDeepResearchPublicBody,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
