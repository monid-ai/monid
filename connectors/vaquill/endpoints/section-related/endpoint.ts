import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";

/**
 * `GET /us/statutes/section/{act_id}/related`: the sections on either side.
 *
 * 2 credits however wide the window, refunded upstream when the section has
 * no neighbor on either side (live 2026-12-13). `limit` is a display knob,
 * not a price knob.
 *
 * A citation in place of the actId adds the 1-credit lookup on its own
 * line, kept even when the rest of the call is free (`ACT_ID_SHAPE` in
 * ../../schema/common.ts tells the two apart; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Neighboring Sections",
        summary:
            "Get the sections immediately before and after a law section, " +
            "in statutory order.",
        description:
            "Read what sits either side of a section in its own chapter or " +
            "code, where the definitions it relies on and the exceptions to " +
            "it usually live. Returns the section itself, previous and next " +
            "lists of full section records, and the container label the " +
            "neighbors were drawn from. Ordering is natural (9 before 10, " +
            "1983 before 1983a) and never crosses the containing chapter. " +
            "Supports up to 10 sections per side. Suited for reading a " +
            "provision in context, which relevance-ranked search cannot do.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/get-the-sections-around-this-one",
        categories: ["legal-research"],
        notes: [
            "Free when the section has no neighbor on either side.",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
        ],
    },
    request: { method: "GET", path: "/us/statutes/section/{act_id}/related" },
    input: {
        schema: {
            pathParams: zActIdPathParams,
            queryParams: z.object({
                limit: z.number().int().min(1).max(10).optional().describe(
                    "How many sections to return on EACH side (1-10, " +
                        "default 3).",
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
                        "one per call that returns a neighbor on either " +
                        "side; a section with none is refunded",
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
            const before = utils.json.optionalLen(data.output, "$.previous");
            const after = utils.json.optionalLen(data.output, "$.next");
            const answered = (before ?? 0) + (after ?? 0) > 0;
            return {
                counts: {
                    call: paid && answered ? 1 : 0,
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
