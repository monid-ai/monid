import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

/** GET /v1/funding — Find technology funding filings */
export default defineEndpoint({
    meta: {
        displayName: "Find technology funding filings",
        summary:
            "Browse recent SEC Form D filings for operating technology businesses with offering amounts, sold capital, and verified B2B distribution-gap enrichment.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/funding" },
    input: { schema: { queryParams } },
});
