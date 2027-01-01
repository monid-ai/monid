import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/changes`: the change feed for keeping a copy in sync.
 *
 * 1 credit a page, an empty page included, charged only when Vaquill's receipt
 * is above 0: a call it refunds (receipt 0 or none) is free.
 */
export default defineEndpoint({
    meta: {
        displayName: "US Case Changes",
        summary: "List the US court cases added, changed or removed since a " +
            "moment.",
        description:
            "A change feed for keeping a copy in sync, oldest change first. " +
            "Each row carries the caseId, changeType (upsert, or removed " +
            "when the case was taken down and the copy should be deleted), " +
            "whether it was added or updated, and when. Page with " +
            "nextCursor and the same since; start the next sync from asOf.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/cases-added-or-changed-since-a-moment",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/cases/changes" },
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
