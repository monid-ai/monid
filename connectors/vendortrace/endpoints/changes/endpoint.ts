import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Read recorded vendor changes",
        summary:
            "Look up observed vendor additions and removals. Supply a company domain or vendor slug.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/changes" },
    input: { schema: { queryParams } },
});
