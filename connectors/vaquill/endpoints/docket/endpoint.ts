import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDocketId } from "../../schema/case-law.ts";

/**
 * `GET /us/dockets/{docket_id}`: one docket.
 *
 * Flat 1 credit; a 404 is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Docket",
        summary:
            "Get one US court docket by its id, with the cases decided in " +
            "it.",
        description:
            "One docket: court, docket number, caption, filing, argument " +
            "and termination dates, assigned judge, nature of suit, cause, " +
            "the court appealed from, and the ids of its cases and oral " +
            "arguments. Docket entries and filed documents are not held.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/get-a-docket",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/dockets/{docket_id}" },
    input: {
        schema: {
            pathParams: z.object({ docket_id: zDocketId }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
