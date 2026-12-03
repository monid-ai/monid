import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmailFindBody } from "./schema/inputs.ts";

/** Boomerang Email Finder, name + company domain —
 *  `enrichment.email-finder.single`, Essential tier. Async (provider
 *  lifecycle) with a widened run window: addresses are verified against
 *  the company's mail servers. */
export default defineEndpoint({
    meta: {
        displayName: "Find Work Email",
        summary:
            "Find a person's work email from their name and company domain.",
        description: "Find one person's work email address from their " +
            "first name, last name and company domain. Returns { id, " +
            "status, found, emailFound, creditsUsed, outputJson: [ { " +
            "email, email_status, email_found, first_name, last_name, " +
            "domain, ... } ] }. Charged only when an email is found " +
            "(found: 1); a miss completes with found: 0 and is free. " +
            "Suited for building an outreach list from names and " +
            "companies. Have a LinkedIn URL instead? Use " +
            "email-find-linkedin. Only know the company name? Resolve its " +
            "domain first with linkedin/company.",
        docsUrl: "https://app.theboomerang.co/docs/api#tag/email-finder",
        categories: ["people-enrichment"],
        notes: [
            "Slower than a profile lookup: addresses are verified against " +
            "the company's mail servers. Typically 1-3 minutes; a few " +
            "lookups take up to ~20 minutes.",
        ],
    },
    endpoint: "/email/find",
    request: { method: "POST", path: "/requests/single" },
    input: {
        schema: { body: zEmailFindBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                type: "enrichment.email-finder.single",
                options: { tier: "essential" },
            }),
        }),
    },
    // p50 ~80 s, p90 ~19 min on production singles (2026-11-19)
    timeouts: { runMs: 1_800_000, pollMs: 30_000 },
    usage: {
        /** USD 0.005 per email found — Boomerang's list rate for the
         *  Essential tier from a name and domain (GET /api/v1/pricing,
         *  2026-12-04; observed on a live hit 2026-11-20). A miss draws
         *  nothing. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "emails found",
            consumes: { credit: "default", amount: 0.005 },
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
