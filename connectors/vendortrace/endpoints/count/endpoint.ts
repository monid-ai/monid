import { defineEndpoint, UsageModelKind } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Count matching companies",
        summary:
            "Estimate the size of a company search before fetching its results.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/discover/count" },
    input: { schema: { queryParams } },
    usage: {
        model: { kind: UsageModelKind.FREE },
        estimate: () => ({ counts: {} }),
        evidence: () => ({ counts: {} }),
    },
});
