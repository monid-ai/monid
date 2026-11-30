import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Echo Models",
        summary: "List the Slashy Labs models available to your API key.",
        description:
            "Returns the OpenAI-compatible list of models available on the " +
            "Slashy Labs Echo API (currently `echo`). Free metadata read.",
        docsUrl: "https://labs.slashy.com/docs/api-reference/list-models",
        categories: ["text-generation"],
    },
    request: { method: "GET", path: "/v1/models" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
