import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zStatuteCountBody } from "./schema/inputs.ts";

/**
 * `POST /us/statutes/count`: how many sections are in a scope.
 *
 * ANSWERED-OR-REFUNDED at 1 credit. Measured live 2026-09-17: a real scope
 * billed 1, and a scope that holds nothing returned 200 with `count: 0` and
 * billed 0. Counted 1 or 0 for the same reason the other lookups are: a
 * flat fold would bill for a refunded call.
 */
export default defineEndpoint({
    meta: {
        displayName: "Count Sections in Scope",
        summary: "Count the law sections in a jurisdiction, corpus, code, " +
            "title, chapter, or part.",
        description: "Size a body of law before walking it. Takes the same " +
            "scoping filters as search (corpusType, state, code, article, " +
            "titleNumber, chapter, part, actStatus, excludeRepealed) and, " +
            "optionally, a Boolean expression. Returns the section count, " +
            "isExact, and the scope echoed back. Suited for budgeting a " +
            "hierarchy walk or a bulk read, and for confirming a filter " +
            "combination matches something before searching within it.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/count-the-sections-in-a-scope",
        categories: ["legal-research"],
        notes: [
            "Free when the scope matches no sections.",
            "Send query and matchType 'boolean' together, or neither. Scope " +
            "filters pair as on search: titleNumber needs corpusType USC or " +
            "CFR, and chapter and part need titleNumber or code.",
        ],
    },
    request: { method: "POST", path: "/us/statutes/count" },
    input: { schema: { body: zStatuteCountBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "answered count",
            description:
                "one per call that counts a non-empty scope; an empty " +
                "scope is refunded",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const found = utils.json.optionalNum(data.output, "$.count") ?? 0;
            return { counts: { RESULT: paid && found > 0 ? 1 : 0 } };
        },
    },
});
