import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCaseId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/{case_id}/citations`: the citation graph around one case.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free; a 404 is not
 * charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Case Citations",
        summary: "List the cases that cite a US court case, or the cases it " +
            "cites.",
        description:
            "The citation graph around one case, ordered by how often the " +
            "case is mentioned. Each row carries the other case, " +
            "mentionCount, and the strongest treatment found (overruled, " +
            "distinguished, followed and others) with its category and " +
            "confidence, or null when none is held. The cited_by list of a " +
            "landmark case can time out with a free 503; try again after a " +
            "few seconds.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/case-citations-in-either-direction",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/cases/{case_id}/citations" },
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
