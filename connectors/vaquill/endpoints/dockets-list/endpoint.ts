import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/dockets/list`: dockets by court, number, party, date or judge.
 *
 * 2 credits a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Dockets",
        summary:
            "Find US court dockets by court, number, party, date or judge.",
        description:
            "Dockets that match a set of filters: docket number, caption, " +
            "filing and termination dates, assigned judge, nature of suit, " +
            "cause and jurisdiction basis. Returns each docket's record " +
            "with its docketId. Docket entries and filed documents are not " +
            "held.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-and-search-dockets",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
            "A window whose start is after its end (dateFrom after dateTo, or " +
            "terminatedFrom after terminatedTo) is a 422 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/us/dockets/list" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 2 },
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
