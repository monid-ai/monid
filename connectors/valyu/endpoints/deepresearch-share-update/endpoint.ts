import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { freeConsolidate, freeEvidence } from "../../usage.ts";
import {
    zValyuDeepResearchShareUpdateBody,
    zValyuDeepResearchShareUpdatePathParams,
} from "./schema/inputs.ts";

/** POST /v1/deepresearch/tasks/{id}/share — Update DeepResearch Sharing */
export default defineEndpoint({
    meta: {
        displayName: "Update DeepResearch Sharing",
        summary:
            "Add or remove people and domains shared on a DeepResearch report.",
        description:
            "Atomically add or remove email addresses and company domains " +
            "allowed to view a private DeepResearch report (up to 100 " +
            "entries total). Additions and removals apply together or not " +
            "at all. Independent of the public flag.",
        docsUrl:
            "https://docs.valyu.ai/api-reference/endpoint/deepresearch-share-update",
        categories: ["agents"],
        notes: [
            "At least one of add or remove must be provided. Public email " +
            "providers (e.g. gmail.com, outlook.com) cannot be added as " +
            "whole domains.",
        ],
    },
    // Explicit identity disambiguates POST from GET on /v1/deepresearch/tasks/{id}/share (D22).
    endpoint: "/v1/deepresearch/tasks/{id}/share/update",
    request: { method: "POST", path: "/v1/deepresearch/tasks/{id}/share" },
    input: {
        schema: {
            pathParams: zValyuDeepResearchShareUpdatePathParams,
            body: z.union([
                zValyuDeepResearchShareUpdateBody.extend({
                    add: zValyuDeepResearchShareUpdateBody.shape.add.unwrap()
                        .min(1),
                }),
                zValyuDeepResearchShareUpdateBody.extend({
                    remove: zValyuDeepResearchShareUpdateBody.shape.remove
                        .unwrap().min(1),
                }),
            ]),
        },
    },
    timeouts: { requestMs: 30_000, runMs: 60_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: freeConsolidate,
        evidence: freeEvidence,
    },
});
