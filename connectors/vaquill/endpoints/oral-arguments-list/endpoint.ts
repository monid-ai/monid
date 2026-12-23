import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/oral-arguments/list`: oral arguments by court, docket or date.
 *
 * Flat 1 credit a page, an empty page included.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Oral Arguments",
        summary:
            "List US court oral arguments by court, docket or date, newest " +
            "first.",
        description:
            "Each row carries the case name, court, docket number, argument " +
            "date, length in seconds, and sourceUrl, the court's own " +
            "recording where one is linked. No audio file or transcript is " +
            "served.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-oral-arguments",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/oral-arguments/list" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
