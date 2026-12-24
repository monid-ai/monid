import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";

/**
 * `GET /us/statutes/section/{act_id}/definitions`: the terms that govern it.
 *
 * ANSWERED-OR-REFUNDED at 2 credits. When no terms can be returned the
 * vendor refunds the call (live 2026-09-17: a California section whose
 * definitions could not be parsed reported 0).
 *
 * A citation in place of the actId adds the 1-credit lookup on its own
 * line, kept even when the rest of the call is free (`ACT_ID_SHAPE` in
 * ../../schema/common.ts tells the two apart; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Defined Terms",
        summary: "Get the statutory definitions that govern a law section, " +
            "parsed from its chapter.",
        description:
            "A statute's terms of art are defined in a separate section of " +
            "the chapter, not in the provision being read. Returns the " +
            "section, definitionsSection (where the terms came from, so a " +
            "definition can be cited to the provision that carries it), " +
            "terms with their defining text, total, and a note when nothing " +
            "could be parsed. Strongest on the United States Code; CFR and " +
            "state codes are best-effort. Suited for reading 'person', " +
            "'employee', or 'covered entity' as the statute defines it " +
            "before applying a provision.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/get-the-defined-terms-that-govern-this-section",
        categories: ["legal-research"],
        notes: [
            "Free when no defined terms can be returned (the response " +
            "explains why in note).",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
        ],
    },
    request: {
        method: "GET",
        path: "/us/statutes/section/{act_id}/definitions",
    },
    input: {
        schema: {
            pathParams: zActIdPathParams,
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
                    label: "answered lookup",
                    description:
                        "one per call that returns at least one defined " +
                        "term; a call that returns none is refunded",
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
                (utils.json.optionalLen(data.output, "$.terms") ?? 0) > 0;
            return {
                counts: {
                    call: paid && answered ? 1 : 0,
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
