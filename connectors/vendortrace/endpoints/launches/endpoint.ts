import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find recent product launches",
        summary:
            "Browse tracked B2B product launches from YC, Show HN, GitHub and Product Hunt.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/launches" },
    input: { schema: { queryParams } },
});
