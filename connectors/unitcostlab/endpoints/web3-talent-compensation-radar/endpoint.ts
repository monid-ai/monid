import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Web3/AI Comp Radar",
        summary:
            "Web3.career × Wellfound × Built In × Surf × GitHub engineering comp radar — $0.45/call.",
        description:
            "Use when benchmarking Web3 or AI engineering salary bands, remote mix and hiring velocity for a specific startup or protocol. Requires company_slug and role_query (optional github_org, location). Reports Web3.career and Wellfound employer pay separately from Built In market benchmarks. $0.45/call ($0 on errors). Not for broad general-enterprise Glassdoor culture reviews or executive background checks.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/web3-talent-compensation-radar.json",
        categories: ["jobs"],
        notes: [
            "Requires company_slug and role_query (optional github_org, location).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/web3-talent-compensation-radar",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R44 report",
            consumes: { credit: "default", amount: 0.45 },
        },
    },
});
