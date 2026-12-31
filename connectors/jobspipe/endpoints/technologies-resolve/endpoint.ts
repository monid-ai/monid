import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJobsPipeResolveBody } from "./schema/inputs.ts";

/** `POST /v1/technologies/resolve` — product names or vendor domains as
 *  technology slugs. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Resolve Technology Names",
        summary: "Map product names or vendor domains to technology slugs, " +
            "free.",
        description:
            "Resolve tool names as you have them (Snowflake, okta.com, " +
            "Google Analytics 4) to the technology slugs the technology " +
            "filters take. Returns each match's slug, name and how it " +
            "matched. Supports up to 2,000 names or vendor domains a " +
            "call. Suited for turning a list of tools into filters for " +
            "/companies/search and /jobs/search. To find the companies " +
            "using these technologies, pass the returned slugs to " +
            "jobspipe#companies/search.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/technologies",
        categories: ["company-enrichment"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "POST", path: "/technologies/resolve" },
    input: {
        schema: { body: zJobsPipeResolveBody },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
