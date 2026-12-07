import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Opinion Texts (Batch)",
        summary: "The text of up to 20 opinions.",
        description:
            "The text of up to 20 opinions in one call. Ids with no text to serve are listed apart and not charged.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "POST", path: "/us/opinions/batch" },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 6 },
        },
        /** Distinct ids: the vendor collapses duplicates before pricing. */
        estimate: ({ data }) => {
            const ids = data.input.body.opinionIds;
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
