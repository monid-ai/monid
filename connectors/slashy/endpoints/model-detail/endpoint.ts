import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSlashyModelDetailPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Retrieve Echo Model",
        summary: "Retrieve metadata for a specific Slashy Labs model.",
        description:
            "Returns OpenAI-compatible metadata for a single Slashy Labs " +
            "model by ID (e.g. `echo`). Returns 404 model_not_found for " +
            "unknown IDs. Free metadata read.",
        docsUrl: "https://labs.slashy.com/docs/api-reference/retrieve-a-model",
        categories: ["text-generation"],
    },
    request: { method: "GET", path: "/v1/models/{model}" },
    input: {
        schema: {
            pathParams: zSlashyModelDetailPathParams,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
