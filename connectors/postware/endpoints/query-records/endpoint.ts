import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zQueryRecordsBody, zQueryRecordsPathParams } from "./schema/inputs.ts";

/** POST /w/{workspace}/v1/{model}/query — filter and sort records. */
export default defineEndpoint({
    meta: {
        displayName: "Query Records",
        summary: "Find records of one model with filters, search and " +
            "sorting.",
        description: "Queries one model in the buyer's workspace — person, " +
            "organization, deal, invoice, subscription, ticket and the " +
            "rest — with a where filter, full-text search, ordering, " +
            "field selection and cursor paging. Returns the matching " +
            "records and a next_cursor to pass back for the next page. " +
            "Use it to check for an existing record before creating one.",
        docsUrl: "https://postware.ai/docs/api",
        notes: [
            "workspace and model go in pathParams; the filter goes in " +
            'body, e.g. {"where": {"emails.value": ' +
            '"jane@example.com"}, "limit": 5}.',
            "An unknown model answers 404 not_found; a bad filter " +
            "answers 400 validation_failed. Both are free.",
        ],
    },
    request: { method: "POST", path: "/w/{workspace}/v1/{model}/query" },
    input: {
        schema: {
            pathParams: zQueryRecordsPathParams,
            body: zQueryRecordsBody,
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
