import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get US Cases (Batch)",
        summary: "Up to 50 court decisions in one call.",
        description:
            "The same record as one case lookup, for up to 50 case ids. Ids that match nothing are listed in `notFound` and not charged.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "POST", path: "/us/cases/batch" },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 2 },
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
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.results") ?? 0,
            },
        }),
    },
});
