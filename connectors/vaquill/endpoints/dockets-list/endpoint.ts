import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/dockets/list`: dockets by court, number, party, date or judge.
 *
 * Flat 2 credits a page, an empty page included.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Dockets",
        summary:
            "Find US court dockets by court, number, party, date or judge.",
        description:
            "Dockets that match a set of filters: docket number, caption, " +
            "filing and termination dates, assigned judge, nature of suit, " +
            "cause and jurisdiction basis. Returns each docket's record " +
            "with its docketId. Docket entries and filed documents are not " +
            "held.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-and-search-dockets",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/dockets/list" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
