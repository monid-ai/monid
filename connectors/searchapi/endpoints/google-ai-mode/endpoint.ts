import { z } from "zod";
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
        notes: [
            "Pass at least one of `q` or `url`; a request with neither is " +
            "rejected before the wire.",
            "`conversation_token` cannot be combined with `url`. Once a " +
            "conversation ends the follow-up returns a 400: do not retry " +
            "it, start a new conversation with `q` and no token.",
        ],
    },
    endpoint: "/google/ai-mode",
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            // the selector alternatives compile to anyOf (D4)
            queryParams: z.union([
                zQuery.required({ q: true }),
                zQuery.required({ url: true }),
            ]),
        },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_ai_mode",
            },
        }),
    },
});
