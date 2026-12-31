import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJudgeId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/judges/{judge_id}/disclosures`: the disclosure reports held for
 * one judge.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free; a 404 is not
 * charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Judge Financial Disclosures",
        summary: "List the financial disclosure reports filed by one US judge.",
        description:
            "Which disclosure reports are held for a judge, newest year " +
            "first: report year, type and page count. Headers only: the " +
            "reports' files and their line items (investments, gifts, " +
            "positions) are not available.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-a-judges-financial-disclosures",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/judges/{judge_id}/disclosures" },
    input: {
        schema: {
            pathParams: z.object({ judge_id: zJudgeId }).strict(),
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
