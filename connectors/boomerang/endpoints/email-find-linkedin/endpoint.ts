import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailFindLinkedinBody } from "./schema/inputs.ts";

/** Boomerang Email Finder, LinkedIn profile URL —
 *  `enrichment.email-finder.single` with `inputKind: linkedin-url`,
 *  Essential tier. Async (provider lifecycle), widened run window. */
export default defineEndpoint({
    meta: {
        displayName: "Find Work Email from LinkedIn",
        summary: "Find a person's work email from their LinkedIn profile URL.",
        description: "Find one person's work email address from their " +
            "LinkedIn profile URL: Boomerang reads the profile's current " +
            "employer, then finds and verifies the address. Returns { id, " +
            "status, found, emailFound, creditsUsed, outputJson: [ { " +
            "email, email_status, email_found, first_name, last_name, " +
            "domain, linkedin_url, ... } ] }. Charged only when an email " +
            "is found (found: 1); a miss completes with found: 0 and is " +
            "free. Have the name and company domain instead? email-find " +
            "is cheaper.",
        docsUrl: "https://app.theboomerang.co/docs/api#tag/email-finder",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "Slower than a profile lookup: addresses are verified against " +
            "the company's mail servers. Typically 1-3 minutes; a few " +
            "lookups take up to ~20 minutes.",
        ],
    },
    endpoint: "/email/find-from-linkedin",
    request: { method: "POST", path: "/requests/single" },
    input: {
        schema: { body: zEmailFindLinkedinBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                type: "enrichment.email-finder.single",
                options: { tier: "essential", inputKind: "linkedin-url" },
            }),
        }),
    },
    // p50 ~80 s, p90 ~19 min on production singles (2026-11-19)
    timeouts: { runMs: 1_800_000, pollMs: 30_000 },
    usage: {
        /** USD 0.01 per email found — Boomerang's list rate for the
         *  Essential tier from a LinkedIn URL (GET /api/v1/pricing,
         *  2026-12-04; observed on a live hit 2026-11-20). A miss draws
         *  nothing. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "emails found",
            consumes: { credit: "default", amount: 0.01 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.found");
            return {
                counts: {
                    RESULT: typeof found === "number" && found > 0 ? 1 : 0,
                },
            };
        },
    },
});
