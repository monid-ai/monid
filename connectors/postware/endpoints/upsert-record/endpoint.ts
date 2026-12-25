import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zUpsertRecordBody, zUpsertRecordPathParams } from "./schema/inputs.ts";

/** POST /w/{workspace}/v1/{model}/upsert — create or update by identity. */
export default defineEndpoint({
    meta: {
        displayName: "Upsert Record",
        summary: "Create a record, or update the one it already matches.",
        description: "Writes one record to the buyer's workspace. If a " +
            "record of that model already matches under the model's " +
            "duplicate rules (a person by email, an organization by " +
            "domain, and so on) it is updated, otherwise a new one is " +
            "created. The response says which with a created flag and " +
            "returns the stored record with its id. Prefer it to a plain " +
            "create so the same real-world thing is never stored twice.",
        docsUrl: "https://postware.ai/docs/api",
        notes: [
            "workspace and model go in pathParams; the record's fields go " +
            'in body, e.g. {"name": {"full": "Jane Example"}, ' +
            '"emails": [{"value": "jane@example.com", ' +
            '"primary": true}]}.',
            "A field the model does not have answers 400 " +
            "validation_failed, which is free.",
        ],
    },
    request: { method: "POST", path: "/w/{workspace}/v1/{model}/upsert" },
    input: {
        schema: {
            pathParams: zUpsertRecordPathParams,
            body: zUpsertRecordBody,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
