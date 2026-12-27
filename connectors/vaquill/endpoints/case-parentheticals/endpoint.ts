import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCaseId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/{case_id}/parentheticals`: how later courts sum a case up.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free; a 404 is not
 * charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Case Parentheticals",
        summary: "List how later US decisions sum up a case in their " +
            "parentheticals.",
        description:
            "What later courts say a case stands for, in their own words, " +
            "such as '(holding that ...)', best first. Each row carries the " +
            "text, the case and opinion that wrote it, and the opinion it " +
            "describes. Suited for learning a case's holding without " +
            "reading the opinion.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/parentheticals-describing-a-decision",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/cases/{case_id}/parentheticals" },
    input: {
        schema: {
            pathParams: z.object({ case_id: zCaseId }).strict(),
            queryParams: zInput,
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
