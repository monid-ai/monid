import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `POST /us/cases/batch`: up to 50 cases in one call.
 *
 * 1 credit per case returned (`results`); an id that matches no case is
 * listed in `notFound` and not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get US Cases (Batch)",
        summary: "Get the records of up to 50 US court cases in one call.",
        description:
            "The same record as a single case lookup, for up to 50 case " +
            "ids, in the order sent: court, dates, parties, reporter " +
            "citations, judges and the ids of its opinions. Ids that match " +
            "nothing come back in notFound. Opinion text is a separate " +
            "call.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/get-several-us-court-decisions",
        categories: ["legal-research"],
        notes: [
            "1 credit per case returned. Ids in notFound are free; the hold " +
            "covers every distinct id sent.",
        ],
    },
    request: { method: "POST", path: "/us/cases/batch" },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "cases returned",
        },
        /** Distinct ids: the vendor collapses duplicates before pricing. */
        estimate: ({ data }) => {
            const ids = data.input.body.caseIds;
            return {
                counts: {
                    RESULT: ids.filter((id, at) =>
                        ids.indexOf(id) === at
                    ).length,
                },
            };
        },
        /** One per row served. The ids Vaquill does not charge sit in
         *  their own lists beside `results`, never in it. */
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const rows = utils.json.optionalLen(data.output, "$.results");
            return { counts: { RESULT: paid ? rows ?? 0 : 0 } };
        },
    },
});
