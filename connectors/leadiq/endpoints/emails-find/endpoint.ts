import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { PERSON_CLUE_NOTES, zPersonClue } from "../../schema/person-clue.ts";

/**
 * POST /v1/emails/find — one person clue in, one work email out. One
 * work-email data point when found; a miss is a free 200 `found: false`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Work Email",
        summary:
            "Find one verified work email for a person; billed only when an email is found.",
        description: "Built for waterfall use: one person clue in — a " +
            "LinkedIn URL, a LeadIQ person id, an email, or a name " +
            "together with a company — and one work email out. Returns " +
            "`found` and, when true, the `email`, its verification " +
            "`status` (Verified or VerifiedLikely), and the person's " +
            "`personId` and `linkedinUrl`. Only verified addresses count: " +
            "an unverified or invalid address, an unknown person, or an " +
            "ambiguous clue is `found: false`. Billed when an email is " +
            "found; a miss is free, so it is safe to try first in a " +
            "chain of providers.",
        docsUrl: "https://data.leadiq.com/docs",
        categories: ["people-enrichment"],
        notes: PERSON_CLUE_NOTES,
    },
    request: { method: "POST", path: "/v1/emails/find" },
    input: { schema: { body: zPersonClue } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "work emails found",
            consumes: { credit: "work_email", amount: 1 },
        },
        /** One clue, one possible email. */
        estimate: () => ({ counts: { "RESULT": 1 } }),
        /** Billed on `found: true` alone. Source-identical to
         *  phones/find ⇒ one fnTable entry. */
        evidence: ({ data, utils }) => ({
            counts: {
                "RESULT":
                    utils.json.optionalGet(data.output, "$.found") === true
                        ? 1
                        : 0,
            },
        }),
    },
});
