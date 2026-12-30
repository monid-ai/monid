import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";

/**
 * `GET /us/statutes/section/{act_id}/cited-by`: the inbound citations.
 *
 * ANSWERED-OR-REFUNDED at 2 credits, the same shape as `#cross-state` and
 * `#definitions`. A section outside USC/CFR has no cross-reference index,
 * answers an empty list with a `note`, and is refunded (live 2026-09-17: a
 * California section reported 0).
 *
 * A citation in place of the actId adds the 1-credit lookup on its own
 * line, kept even when the rest of the call is free (`ACT_ID_SHAPE` in
 * ../../schema/common.ts tells the two apart; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Citing Sections",
        summary:
            "List the US Code and CFR sections whose text cross-references " +
            "a given section.",
        description:
            "Reverse citation lookup: which provisions elsewhere in the " +
            "code depend on this one. Returns the section, citers (one full " +
            "section record per citing section, in statutory order), total " +
            "(the full count), returned (this page), truncated, and a note " +
            "when the answer is not a real zero. Covers United States Code " +
            "and Code of Federal Regulations sections; state codes and " +
            "Federal Register rules carry no cross-reference index. Suited " +
            "for impact analysis: if this section changes, what else is " +
            "affected. Treat a result as evidence of a citation, not proof " +
            "there are no others.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/find-the-sections-that-cite-this-one",
        categories: ["legal-research"],
        notes: [
            "Free when the section's corpus has no cross-reference index " +
            "(the response explains why in note).",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
        ],
    },
    request: { method: "GET", path: "/us/statutes/section/{act_id}/cited-by" },
    input: {
        schema: {
            pathParams: zActIdPathParams,
            queryParams: z.object({
                limit: z.number().int().min(1).max(100).optional().describe(
                    "Maximum citing sections on this page (1-100, default " +
                        "25).",
                ),
                offset: z.number().int().min(0).max(5000).optional().describe(
                    "Citing sections to skip (0-5000). Take it from " +
                        "nextOffset.",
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
                    label: "answered lookup",
                    description:
                        "one per call that returns at least one citing " +
                        "section, whatever the count; a call that finds none " +
                        "is refunded",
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
                (utils.json.optionalLen(data.output, "$.citers") ?? 0) > 0;
            return {
                counts: {
                    call: paid && answered ? 1 : 0,
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
