import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

/** GET /v1/discover — Find companies by public signals */
export default defineEndpoint({
    meta: {
        displayName: "Find companies by public signals",
        summary:
            "Search indexed B2B companies by AI search bot blocks, Cloudflare AI Crawl Control, Trust Center (Vanta, Drata, SafeBase), tech stack, hiring triggers, Enterprise/SSO pricing motion, paid ad tags, comparison pages, and status/changelog velocity.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/discover" },
    input: { schema: { queryParams } },
});
