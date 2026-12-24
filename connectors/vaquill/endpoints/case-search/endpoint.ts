import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `POST /us/cases/search`: full-text search over US court opinions.
 *
 * 2 credits a page, an empty page included when Vaquill charges it: its
 * receipt is the bill, and a page it refunds (receipt 0 or none) is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search US Case Law",
        summary: "Search the full text of US court opinions by word, phrase, " +
            "court, judge or date.",
        description:
            "Full-text search over US federal and state court opinions, one " +
            "result per case. Returns the case (name, court, date, reporter " +
            "citations, citedByCount), leadOpinionId and the matching " +
            "passages with their character offsets. Supports exact phrases " +
            "and filters for court, state, judge, date, case name, docket " +
            "number, publication status and citation count. poolTruncated: " +
            "true means more matches exist than can be paged to. Sorting by " +
            "cited_by can run out of time on a common query and return a " +
            "free 422. Drop sort or narrow the query. A null status on a " +
            "case does not mean it is good law.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/search-us-court-opinions",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
            "Already know the citation? The case resolver costs half a " +
            "search per citation and confirms the case exists. To read a " +
            "result's opinion, pass its leadOpinionId (or its opinionId " +
            "when that is null) to the opinion text endpoint. Statutes and " +
            "regulations are in the statutes search.",
        ],
    },
    request: { method: "POST", path: "/us/cases/search" },
    input: { schema: { body: zInput } },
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
