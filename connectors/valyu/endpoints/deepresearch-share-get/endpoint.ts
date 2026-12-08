import { defineEndpoint, UsageModelKind } from "@shared/core";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import { zValyuDeepResearchShareGetPathParams } from "./schema/inputs.ts";

/** GET /v1/deepresearch/tasks/{id}/share — Get DeepResearch Sharing */
export default defineEndpoint({
    meta: {
        displayName: "Get DeepResearch Sharing",
        summary:
            "List people and domains a DeepResearch report is shared with.",
        description:
            "Retrieve the list of email addresses and company domains " +
            "granted private access to a DeepResearch report, along with " +
            "the share_url and public flag.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-share-get",
        categories: ["agents"],
    },
    endpoint: "/v1/deepresearch/tasks/{id}/share",
    request: { method: "GET", path: "/v1/deepresearch/tasks/{id}/share" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchShareGetPathParams,
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
