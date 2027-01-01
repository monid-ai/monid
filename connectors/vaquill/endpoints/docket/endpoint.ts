import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDocketId } from "../../schema/case-law.ts";

/**
 * `GET /us/dockets/{docket_id}`: one docket.
 *
 * 1 credit, charged only when Vaquill's receipt is above 0: a call it refunds
 * (receipt 0 or none) is free; a 404 is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Docket",
        summary:
            "Get one US court docket by its id, with the cases decided in " +
            "it.",
        description:
            "One docket: court, docket number, caption, filing, argument " +
            "and termination dates, assigned judge, nature of suit, cause, " +
            "the court appealed from, and the ids of its cases and oral " +
            "arguments. Docket entries and filed documents are not held.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/get-a-docket",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/dockets/{docket_id}" },
    input: {
        schema: {
            pathParams: z.object({ docket_id: zDocketId }).strict(),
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
