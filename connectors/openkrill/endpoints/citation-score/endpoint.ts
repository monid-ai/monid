import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "AI Citation Readiness Score",
        summary: "Score how ready one page is to be quoted by AI answers.",
        description:
            "Reads one page, or scores pasted HTML or text, and returns a " +
            "score with the checks behind it and fixes. The score is a " +
            "heuristic and does not query any AI engine.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["geo"],
    },
    endpoint: "/geo/citation-score",
    request: { method: "POST", path: "/seo-audit/tools/score_page_citation" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
