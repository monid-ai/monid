import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { PERSON_CLUE_NOTES, zPersonClue } from "../../schema/person-clue.ts";

/**
 * POST /v1/phones/find — one person clue in, one phone number out. One
 * phone data point when found; a miss is a free 200 `found: false`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Phone Number",
        summary:
            "Find one phone number for a person, a mobile when there is one; billed only when found.",
        description: "Built for waterfall use: one person clue in — a " +
            "LinkedIn URL, a LeadIQ person id, an email, or a name " +
            "together with a company — and one phone number out, a " +
            "mobile when there is one. Returns `found` and, when true, " +
            "the `phone`, its `type` (such as PersonalMobile or " +
            "WorkMobile), its verification `status`, and the person's " +
            "`personId` and `linkedinUrl`. An unknown person or an " +
            "ambiguous clue is `found: false`. Billed when a number is " +
            "found; a miss is free, so it is safe to try first in a " +
            "chain of providers.",
        docsUrl: "https://data.leadiq.com/docs",
        categories: ["people-enrichment"],
        notes: [
            ...PERSON_CLUE_NOTES,
            "Only people with a personal phone on file are found; a " +
            "person with only a work line is a miss.",
        ],
    },
    request: { method: "POST", path: "/v1/phones/find" },
    input: { schema: { body: zPersonClue } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "phone numbers found",
            consumes: { credit: "phone", amount: 1 },
        },
        /** One clue, one possible number. */
        estimate: () => ({ counts: { "RESULT": 1 } }),
        /** Billed on `found: true` alone. Source-identical to
         *  emails/find ⇒ one fnTable entry. */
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
