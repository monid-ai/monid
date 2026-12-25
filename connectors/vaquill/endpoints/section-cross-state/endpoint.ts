import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";

/**
 * `GET /us/statutes/section/{act_id}/cross-state`: the same provision
 * elsewhere.
 *
 * ANSWERED-OR-REFUNDED at 2 credits, whatever the number of states (live
 * 2026-09-17: five equivalents billed the same as three). A section with NO
 * equivalent returns 200 and is refunded, so the billable quantity is "an
 * answer delivered", counted 1 or 0: a flat line would fold to the full
 * price for a call the vendor refunded once the 0 receipt claims nothing.
 *
 * A citation in place of the actId adds the 1-credit lookup on its own
 * line, kept even when the rest of the call is free (`ACT_ID_SHAPE` in
 * ../../schema/common.ts tells the two apart; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Compare Across States",
        summary: "Find the provisions in other states that cover the same " +
            "subject as a state statute.",
        description:
            "Start from one state statute section and get the comparable " +
            "provision elsewhere, without running one search per state. " +
            "Returns the section, neighbors (at most one provision per " +
            "state, most similar first, each with a similarity score and " +
            "its full section record), statesCovered, and a note when the " +
            "section has no state analogues. Works for state statute " +
            "sections only. Suited for 50-state surveys and multi-state " +
            "compliance. similarity measures how closely two provisions " +
            "read, not whether they impose the same obligation: treat the " +
            "result as a shortlist to read.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/compare-this-provision-against-other-states",
        categories: ["legal-research"],
        notes: [
            "Free when no comparable provision is returned (the response " +
            "explains why in note), except the 1 credit for a citation.",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
        ],
    },
    request: {
        method: "GET",
        path: "/us/statutes/section/{act_id}/cross-state",
    },
    input: {
        schema: {
            pathParams: zActIdPathParams,
            queryParams: z.object({
                limit: z.number().int().min(1).max(25).optional().describe(
                    "Maximum states to return, one provision each (1-25, " +
                        "default 5).",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 2 },
                    label: "answered comparison",
                    description:
                        "one per call that returns at least one equivalent " +
                        "provision, whatever the number of states; a call " +
                        "that finds none is refunded",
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
        /** A pre-run promise cannot know whether the answer comes back
         *  empty, so it quotes the list price. A refunded miss settles
         *  BELOW this, never above. */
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
            const answered =
                (utils.json.optionalLen(data.output, "$.neighbors") ?? 0) > 0;
            return {
                counts: {
                    call: paid && answered ? 1 : 0,
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
