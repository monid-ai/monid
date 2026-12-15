import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailsByLinkedinUrl, zEmailsByUrl } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Find Email",
        summary:
            "A person's email address from their LinkedIn URL; billed only when one is found.",
        description: "Find the email address of a person from their " +
            "LinkedIn profile URL. Returns email (the best address, or " +
            "null when none is found) and emails (every address Village " +
            "holds for them, best first). Answers from Village's stored " +
            "addresses first, then a live lookup whose result Village " +
            "keeps. A null email is a normal 200 and costs nothing. Pair " +
            "with Village People Search, which returns LinkedIn URLs but " +
            "no emails; to go the other way, from an email to the person, " +
            "use Village Reverse Email Lookup.",
        docsUrl:
            "https://docs.village.ai/api-reference/people/get-person-email",
        categories: ["people-enrichment"],
        notes: [
            "1 credit when an email is found; email null costs nothing.",
        ],
    },
    request: { method: "POST", path: "/v2/people/enrich/emails" },
    // `search_deeper` is not an input: it is pinned true below.
    input: {
        schema: {
            body: z.union([
                zEmailsByLinkedinUrl.omit({ search_deeper: true }),
                zEmailsByUrl.omit({ search_deeper: true }),
            ]).describe("Send linkedin_url or url (not both)."),
        },
        /** `search_deeper: true` is how Village skips its private-contact
         *  tier: addresses from the KEY OWNER's own synced contacts. On
         *  Monid every caller shares that key, so the tier must never
         *  answer. Village's public cache still answers first. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                search_deeper: true,
            }),
        }),
    },
    usage: {
        /** "Find a person's email: 1 per email found; free if nothing
         *  comes back" (price sheet, 2026-12-15). Village bills 1 when
         *  `emails` is non-empty unless every address came from the
         *  caller's own contacts — a tier `search_deeper` closes — so a
         *  non-null `email` is exactly a billed answer. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "emails found",
            description: "1 when the answer's email is not null",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const email = utils.json.optionalGet(data.output, "$.data.email");
            return {
                counts: {
                    RESULT: typeof email === "string" && email !== "" ? 1 : 0,
                },
            };
        },
    },
});
