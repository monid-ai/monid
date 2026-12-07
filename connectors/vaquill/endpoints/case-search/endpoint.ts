import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search US Case Law",
        summary: "Full-text search over US court opinions.",
        description:
            "Search the text of US court opinions, best match first, filtered by court, state, decision date, publication status, judge, case name or docket number. Each hit carries the case, its lead opinion id and passages with character offsets into the opinion text.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "POST", path: "/us/cases/search" },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 4 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT:
                    (utils.json.optionalLen(data.output, "$.results") ?? 0) > 0
                        ? 1
                        : 0,
            },
        }),
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.creditsConsumed",
            );
            const rows = utils.json.optionalLen(data.output, "$.results") ?? 0;
            return {
                credits: {
                    ...(typeof value === "number" && rows > 0
                        ? { default: value }
                        : {}),
                },
                output: rest,
            };
        },
    },
});
