import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/judges`: find judges by name, court or active status.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Judges",
        summary: "Find US judges by name, court or active status.",
        description:
            "Find the judgeId the case and docket filters take. Returns " +
            "each judge's name, dates, whether they hold a current " +
            "position, and the ids of the courts they served on. Positions, " +
            "education and political affiliations are in the judge record.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-and-search-judges",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/judges" },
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
