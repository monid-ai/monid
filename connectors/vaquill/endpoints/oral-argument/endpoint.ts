import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOralArgumentId } from "../../schema/case-law.ts";

/**
 * `GET /us/oral-arguments/{argument_id}`: one oral argument.
 *
 * Flat 1 credit; a 404 is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Oral Argument",
        summary: "Get one US court oral argument: case, date, length and " +
            "recording link.",
        description:
            "One oral argument by id: docket, court, case name, argument " +
            "date, length in seconds, the judges where recorded, and " +
            "sourceUrl, the court's own recording where one is linked. No " +
            "audio file or transcript is served.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/get-an-oral-argument",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/oral-arguments/{argument_id}" },
    input: {
        schema: {
            pathParams: z.object({ argument_id: zOralArgumentId }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
