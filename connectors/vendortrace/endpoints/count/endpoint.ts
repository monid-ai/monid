import { defineEndpoint, UsageModelKind } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

/** GET /v1/discover/count — Count matching companies */
export default defineEndpoint({
    meta: {
        displayName: "Count matching companies",
        summary:
            "Free preflight count of indexed B2B companies matching AI search crawlability, Trust Center, tech stack, hiring, pricing/SSO, paid ad tag, or product velocity filters.",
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
