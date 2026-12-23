import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";
import { zSectionChangesQueryParams } from "./schema/inputs.ts";

/**
 * `GET /us/statutes/section/{act_id}/changes`: the observed history.
 *
 * 1 credit, also for an empty history (live 2026-09-17: `changes: []`
 * reported its full price). An empty list means no captured change, not
 * that the section was never amended, and it is an answer.
 *
 * A citation in place of the actId adds the 1-credit lookup on its own
 * line, kept even when the rest of the call is free (`ACT_ID_SHAPE` in
 * ../../schema/common.ts tells the two apart; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Section Change History",
        summary:
            "List the observed additions, amendments, and removals of one " +
            "US law section.",
        description:
            "Every change a corpus refresh has observed to one section: " +
            "when it was added, each time its text was replaced, and " +
            "whether it has since been removed. Returns the section as it " +
            "stands today (null once removed), changes with id, changeKind, " +
            "detectedAt, citation and hasDiff, plus hasMore, cursor, " +
            "observedFrom, and a coverage statement. Supports cursor paging " +
            "in both directions and a changeKind filter. Suited for " +
            "checking whether a provision changed since it was last " +
            "reviewed. detectedAt is when the change was seen, not its " +
            "effective date, and an empty list means no captured change, " +
            "not never amended.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/get-this-sections-change-history",
        categories: ["legal-research"],
        notes: [
            "An empty history is an answer and is charged. It means no " +
            "change was captured, not that the section never changed.",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
        ],
    },
    request: { method: "GET", path: "/us/statutes/section/{act_id}/changes" },
    input: {
        schema: {
            pathParams: zActIdPathParams,
            queryParams: zSectionChangesQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "change history",
                    description: "1 when Vaquill charged the call, 0 when " +
                        "it refunded it",
                },
                lookup: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "citation lookup",
                    description: "1 when act_id is a citation rather than " +
                        "an actId; kept even when the rest of the call is " +
                        "free",
                },
            },
        },
        estimate: ({ data }) => {
            const cited = !/^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/
                .test(data.input.pathParams?.act_id ?? "");
            return { counts: { call: 1, ...(cited ? { lookup: 1 } : {}) } };
        },
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const cited = !/^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/
                .test(data.input.pathParams?.act_id ?? "");
            return {
                counts: {
                    call: paid ? 1 : 0,
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
