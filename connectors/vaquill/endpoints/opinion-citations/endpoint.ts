import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOpinionId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/opinions/{opinion_id}/citations`: the citation graph around one
 * opinion.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free; a 404 is not
 * charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Opinion Citations",
        summary:
            "List the opinions that cite one US court opinion, or the ones " +
            "it cites.",
        description:
            "The citation graph around one opinion, such as a dissent, " +
            "rather than the whole case. Each row carries the other case " +
            "and opinion, mentionCount, and the strongest treatment found " +
            "with its category and confidence, or null when none is held. " +
            "Opinions of the same case are left out.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/opinion-citations-in-either-direction",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/opinions/{opinion_id}/citations" },
    input: {
        schema: {
            pathParams: z.object({ opinion_id: zOpinionId }).strict(),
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
