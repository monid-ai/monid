import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

/** GET /v1/launches — Find recent product launches */
export default defineEndpoint({
    meta: {
        displayName: "Find recent product launches",
        summary:
            "Browse tracked B2B startup launches from YC, Show HN, GitHub, and Product Hunt enriched with AI adoption, paid ad tags, and Distribution-Gap Scores.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/launches" },
    input: { schema: { queryParams } },
});
