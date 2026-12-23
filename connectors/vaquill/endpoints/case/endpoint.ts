import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCaseId } from "../../schema/case-law.ts";

/**
 * `GET /us/cases/{case_id}`: one decision.
 *
 * 1 credit, charged only when Vaquill's receipt is above 0: a call it refunds
 * (receipt 0 or none) is free; a 404 is not charged.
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
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "charged call",
            description: "1 when Vaquill charged the call, 0 when it " +
                "refunded it (creditsConsumed 0 or absent)",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            return { counts: { RESULT: paid ? 1 : 0 } };
        },
    },
});
