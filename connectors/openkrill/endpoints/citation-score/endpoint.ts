import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "AI Citation Readiness Score",
        summary: "Score how ready one page is to be quoted by AI answers.",
        description:
            "Reads one page, or scores pasted HTML, text or a built-in " +
            "sample, and returns a score with the checks behind it and " +
            "fixes. The score is a heuristic and does not query any AI " +
            "engine.",
        notes: ["Pass only one input. The API refuses two with a 400."],
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["geo"],
    },
    endpoint: "/geo/citation-score",
    request: { method: "POST", path: "/seo-audit/tools/score_page_citation" },
    input: {
        schema: {
            body: zBody.and(z.union([
                zBody.required({ url: true }),
                zBody.required({ html: true }),
                zBody.required({ text: true }),
                zBody.required({ sample: true }),
            ])).describe("Provide at least one of url, html, text or sample."),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
