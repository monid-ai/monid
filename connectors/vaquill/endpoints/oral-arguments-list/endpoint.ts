import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/oral-arguments/list`: oral arguments by court, docket or date.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Oral Arguments",
        summary:
            "List US court oral arguments by court, docket or date, newest " +
            "first.",
        description:
            "Each row carries the case name, court, docket number, argument " +
            "date, length in seconds, and sourceUrl, the court's own " +
            "recording where one is linked. No audio file or transcript is " +
            "served.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-oral-arguments",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
            "dateFrom later than dateTo is a 422 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/us/oral-arguments/list" },
    input: { schema: { queryParams: zInput } },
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
