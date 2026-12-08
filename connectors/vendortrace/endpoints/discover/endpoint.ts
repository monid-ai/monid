import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find companies by public signals",
        summary:
            "Find indexed companies by combining observed technology, hiring, trust, pricing and marketing signals.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/discover" },
    input: { schema: { queryParams } },
});
