import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";
import { z } from "zod";
import { zCaseId } from "../../schema/case-law.ts";

const zPath = z.object({ case_id: zCaseId });

export default defineEndpoint({
    meta: {
        displayName: "Case Citations",
        summary: "What a case cites, or what cites it.",
        description:
            "The cases one case cites, or the later cases that cite it, with the treatment label where one is held (overruled, followed, distinguished and others).",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
        notes: [
            "`cited_by` on a very heavily cited case can time out with a retryable 503, which is not charged.",
        ],
    },
    request: { method: "GET", path: "/us/cases/{case_id}/citations" },
    input: { schema: { queryParams: zInput, pathParams: zPath } },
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
