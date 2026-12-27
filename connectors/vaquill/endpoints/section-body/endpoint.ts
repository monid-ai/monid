import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";
import { zSectionBodyQueryParams } from "./schema/inputs.ts";

/**
 * `GET /us/statutes/section/{act_id}/body`: the section's full text.
 *
 * 2 credits whatever the length or `format`. This is the same price that
 * `includeBody` adds per row on search, and that a section with its text
 * costs on the bulk lookup.
 *
 * TEXT-OR-FREE billing, which is why the line is metered rather than flat.
 * Vaquill refunds a call that returns no text (live 2026-12-13: an `asOf`
 * before the held editions answered `available: false` and reported 0), so
 * its 0 receipt claims nothing and the derived fold settles, counting 0. A
 * section that did not exist yet on the `asOf` date is a charged answer
 * (`asOf.existed: false`), and its receipt is the claim that wins.
 *
 * A citation in place of the actId adds the 1-credit lookup on its own
 * line, kept even when the rest of the call is free (`ACT_ID_SHAPE` in
 * ../../schema/common.ts tells the two apart; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Section Text",
        summary: "Get the full official text of one US law section by actId, " +
            "optionally as of a past date.",
        description:
            "Fetch the publisher's text of a statute, regulation, rule, or " +
            "guidance section. Returns html and plain text, sourceUrl (the " +
            "official government page to cite), and, where the section can " +
            "be split, the operative content apart from the sourceCredit " +
            "line and the notes apparatus (amendment, revision, and " +
            "effective-date notes). Supports structured output (markdown " +
            "plus a subsections tree with pinpoint citations) and asOf " +
            "point-in-time retrieval with a provenance block naming the " +
            "edition or observed change the answer rests on. Suited for " +
            "quoting law verbatim, feeding operative text to a model, and " +
            "reading a section as it stood on a past date.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/get-statute-full-text",
        categories: ["legal-research"],
        notes: [
            "Usually free when no text is returned. If asOf.existed is " +
            "false, the call is charged.",
            "Read `asOf.engine` before trusting `asOf.isBounded`, because " +
            "the flag means a different thing under each engine. Under " +
            "`stored_edition` the answer comes from published editions " +
            "served verbatim, and a date before the earliest edition, or " +
            "between two of them, is reported out of coverage rather than " +
            "interpolated from a neighbour. Under `observed_change` the " +
            "text is rebuilt from the before-side of the first change we " +
            "observed after your date, so `isBounded: true` means only " +
            "that no affecting change was observed, which is weaker than " +
            "there having been none.",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
            "structured and pinpoint cannot be combined with asOf.",
        ],
    },
    request: { method: "GET", path: "/us/statutes/section/{act_id}/body" },
    input: {
        schema: {
            pathParams: zActIdPathParams,
            queryParams: zSectionBodyQueryParams,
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
                    label: "section text",
                    description:
                        "one per call that serves the text; a call that " +
                        "returns none (`available: false`) is refunded",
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
            const answered = utils.json.optionalGet(
                data.output,
                "$.available",
            ) !== false;
            return {
                counts: {
                    call: paid && answered ? 1 : 0,
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
