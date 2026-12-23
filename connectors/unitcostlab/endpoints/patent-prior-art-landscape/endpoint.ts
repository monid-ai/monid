import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R11 Patent Prior Art",
        summary:
            "Find patent publications, claim term hits and related academic DOIs ($0.20/call).",
        description:
            "Use when scouting patent prior art, invention claims or competing assignees before filing. Supply invention keywords or a publication number, optionally a patent office. Returns Google Patents leads, priority dates, CPC clusters, claim term hits and related papers by DOI. $0.20/call ($0 on errors). Screening only. No patentability, novelty or freedom-to-operate opinion.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/patent-prior-art-landscape.json",
        categories: ["legal-research"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/patent-prior-art-landscape",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.2 },
        },
    },
});
