import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCaseId } from "../../schema/case-law.ts";

/**
 * `GET /us/cases/{case_id}`: one decision.
 *
 * Flat 1 credit; a 404 is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get US Case",
        summary: "Get one US court case by its id: court, dates, judges and " +
            "opinions.",
        description:
            "One decision: name, court, decision date, docket number, " +
            "publication status, reporter citations, judges, counsel, " +
            "citedByCount and the ids of its opinions. status flags a case " +
            "known to be overruled or otherwise negative; a null status " +
            "does not mean the case is good law. Opinion text is a separate " +
            "call.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/get-a-us-court-decision",
        categories: ["legal-research"],
        notes: [
            "To read the text, pass leadOpinionId (or an id from opinions " +
            "when that is null) to the opinion text endpoint. For many " +
            "cases at once, the case batch costs the same per case in one " +
            "call for up to 50 ids.",
        ],
    },
    request: { method: "GET", path: "/us/cases/{case_id}" },
    input: {
        schema: {
            pathParams: z.object({ case_id: zCaseId }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
