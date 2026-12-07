import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";
import { z } from "zod";
import { zOpinionId } from "../../schema/case-law.ts";

const zPath = z.object({ opinion_id: zOpinionId });

export default defineEndpoint({
    meta: {
        displayName: "Opinion Citations",
        summary: "What an opinion cites, or what cites it.",
        description:
            "Citation edges of one opinion, in either direction, with treatment labels.",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/opinions/{opinion_id}/citations" },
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
