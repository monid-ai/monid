import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOverlapBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Check Overlap",
        summary:
            "Whether two people worked or studied together; billed only when they did.",
        description: "Check whether two people were at the same company or " +
            "school at the same time, from their LinkedIn URLs. Returns " +
            "overlapped (true or false) and each shared company and school " +
            "with the dates and months together, plus both people's titles " +
            "at a shared company. To list everyone a person works with now, " +
            "use Village Find Colleagues.",
        docsUrl: "https://docs.village.ai/api-reference/people/check-overlap",
        categories: ["people-enrichment"],
        notes: [
            "1 credit when the two overlapped; overlapped false costs " +
            "nothing.",
            "It shows shared time, not that the two know each other.",
        ],
    },
    request: { method: "POST", path: "/v2/people/overlap" },
    input: { schema: { body: zOverlapBody } },
    usage: {
        /** "Check overlap: 1 credit when they overlapped, free when they
         *  did not" (price sheet, 2026-12-22). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "overlaps found",
            description: "1 when the answer's overlapped is true",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalGet(
                        data.output,
                        "$.data.overlapped",
                    ) === true
                    ? 1
                    : 0,
            },
        }),
    },
});
