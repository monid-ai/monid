import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/judges`: find judges by name, court or active status.
 *
 * Flat 1 credit a page, an empty page included.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Judges",
        summary: "Find US judges by name, court or active status.",
        description:
            "Find the judgeId the case and docket filters take. Returns " +
            "each judge's name, dates, whether they hold a current " +
            "position, and the ids of the courts they served on. Positions, " +
            "education and political affiliations are in the judge record.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-and-search-judges",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/judges" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
