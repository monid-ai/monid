import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List US Cases",
        summary: "Cases filtered by court, state, judge or date.",
        description:
            "A filter-only list of decisions with no text query, newest first, cursor paginated.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/cases/list" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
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
