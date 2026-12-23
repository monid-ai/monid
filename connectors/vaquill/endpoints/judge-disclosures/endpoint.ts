import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJudgeId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/judges/{judge_id}/disclosures`: the disclosure reports held for
 * one judge.
 *
 * Flat 1 credit a page, an empty page included; a 404 is not charged.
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
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
