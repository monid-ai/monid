import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListModelsPathParams } from "./schema/inputs.ts";

/** GET /w/{workspace}/v1/schema — the models a workspace holds. */
export default defineEndpoint({
    meta: {
        displayName: "List Models",
        summary: "List the data models in a workspace.",
        description: "Lists every model in the buyer's workspace with its " +
            "name, title, group and a one-line description: people, " +
            "organizations, deals, invoices, subscriptions, tickets and " +
            "the rest. Call it first, then read one model's fields with " +
            "postware#w/{workspace}/v1/schema/{model} before writing " +
            "records.",
        docsUrl: "https://postware.ai/docs/api",
    },
    request: { method: "GET", path: "/w/{workspace}/v1/schema" },
    input: { schema: { pathParams: zListModelsPathParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
