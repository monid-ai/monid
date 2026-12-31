import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDescribeModelPathParams } from "./schema/inputs.ts";

/** GET /w/{workspace}/v1/schema/{model} — one model's fields and rules. */
export default defineEndpoint({
    meta: {
        displayName: "Describe Model",
        summary: "Read one model's fields, duplicate rules and an example.",
        description: "Returns one model's JSON Schema, identity (duplicate) " +
            "rules, status categories, extensions, guidance for agents and " +
            "an example record. Read it before creating or upserting " +
            "records of that model so the fields and the duplicate rules " +
            "are right the first time.",
        docsUrl: "https://postware.ai/docs/api",
        notes: [
            "An unknown model answers 404 not_found.",
        ],
    },
    request: { method: "GET", path: "/w/{workspace}/v1/schema/{model}" },
    input: { schema: { pathParams: zDescribeModelPathParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
