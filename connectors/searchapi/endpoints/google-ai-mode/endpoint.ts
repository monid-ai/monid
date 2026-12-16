import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_ai_mode`: Google AI Mode. */
export default defineEndpoint({
    meta: {
        displayName: "Google AI Mode Answers",
        summary:
            "Ask Google AI Mode a question and return its answer as text and " +
            "Markdown, with the sources it cites.",
        description:
            "Ask Google AI Mode a question and get its full answer as text and " +
            "Markdown, with the sources it cites. Good for questions that want " +
            "a written answer rather than ten links, and for checking which " +
            "sites Google's AI cites for a topic. Use `searchapi#google/search` " +
            "for the classic results page (which carries the shorter AI " +
            "Overview).",
        docsUrl: "https://www.searchapi.io/docs/google-ai-mode-api",
        categories: ["ai-search"],
    },
    endpoint: "/google/ai-mode",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_ai_mode`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_ai_mode",
            },
        }),
    },
});
