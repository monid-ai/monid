import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find technology funding filings",
        summary:
            "Browse recent SEC Form D filings for operating technology businesses and their reported offering amounts.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/funding" },
    input: { schema: { queryParams } },
});
