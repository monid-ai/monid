import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/list`: decisions by filter, with no text query.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "List US Cases",
        summary: "List US court decisions by court, state, judge, date or " +
            "publication status.",
        description:
            "Decisions that match a set of filters, with no text query. " +
            "Returns each case's name, court, decision date, docket number, " +
            "reporter citations, citedByCount and leadOpinionId. Suited for " +
            "following a court or a judge, and for walking a date range.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/list-us-court-decisions",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
            "To find cases by what they say, use the case search, which " +
            "searches the opinion text.",
        ],
    },
    request: { method: "GET", path: "/us/cases/list" },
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
