import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/list`: decisions by filter, with no text query.
 *
 * Flat 1 credit a page, an empty page included.
 */
export default defineEndpoint({
    meta: {
        displayName: "List US Cases",
        summary: "List US court decisions by court, state, judge, date or " +
            "publication status.",
        description:
            "Decisions that match a set of filters, with no text query. " +
            "Returns each case's name, court, decision date, docket number, " +
            "reporter citations, citedByCount and leadOpinionId. Suited for " +
            "following a court or a judge, and for walking a date range.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/list-us-court-decisions",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
            "To find cases by what they say, use the case search, which " +
            "searches the opinion text.",
        ],
    },
    request: { method: "GET", path: "/us/cases/list" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
