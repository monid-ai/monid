import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDivisionsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /us/statutes/divisions`: walk the hierarchy.
 *
 * ANSWERED-OR-REFUNDED at 1 credit, which is what makes drilling
 * affordable: a walk from corpus to section is a handful of credits, and a
 * wrong turn costs nothing. Measured live 2026-09-17: a real level billed 1
 * and a title that does not exist returned 200 with an empty `divisions`
 * and billed 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Browse Statutory Hierarchy",
        summary: "Walk a US legal code level by level: titles, chapters, " +
            "parts, then sections.",
        description: "Enumerate a body of law top to bottom without " +
            "searching. Pass the deepest level already known and get the " +
            "level below it: titles of the US Code, chapters of a title, " +
            "sections of a chapter, parts of a CFR title, or a state's " +
            "statutory codes. Returns level, parentLabel, and divisions " +
            "with identifier, name, kind, isLeaf, sectionCount on interior " +
            "nodes, and actId on section leaves, plus truncated and " +
            "nextCursor for long containers. Supports USC, CFR, state " +
            "codes and regulations, court rules, and constitutions. Suited " +
            "for discovering state code identifiers for search, reading a " +
            "chapter in order, and auditing what a container holds.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/browse-the-statutory-hierarchy",
        categories: ["legal-research"],
        notes: [
            "Free for a level that returns no rows.",
            "STATE, REGULATION, STATE_RULES and STATE_CONSTITUTION need " +
            "state. A state title needs code, and a CFR subjectGroup needs " +
            "titleNumber and part.",
        ],
    },
    request: { method: "GET", path: "/us/statutes/divisions" },
    input: { schema: { queryParams: zDivisionsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "answered level",
            description:
                "one per call that returns at least one division; a level " +
                "that does not exist is refunded",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const found = utils.json.optionalLen(data.output, "$.divisions") ??
                0;
            return { counts: { RESULT: paid && found > 0 ? 1 : 0 } };
        },
    },
});
