import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zFindDecisionMakerEmailBody } from "./schema/inputs.ts";

/** POST /find-email/decision-maker - the decision maker in a department
 *  at a company, with their verified email. */
export default defineEndpoint({
    meta: {
        displayName: "Find Decision Maker Email",
        summary: "Find the decision maker in a department at a company, " +
            "with their verified work email.",
        description: "Pick the person who leads a department at a " +
            "company, trying up to five departments in the order given, " +
            "and return them with a work email checked live over SMTP. " +
            "Returns valid_email, email_status, the matched " +
            "decision_maker_category, the person's full, first and last " +
            "name, job title and LinkedIn URL, and the mail provider. " +
            "Supports a company domain or name and the departments ceo, " +
            "engineering, finance, hr, it, logistics, marketing, " +
            "operations, buyer and sales. Suited for account-based " +
            "prospecting and reaching the right buyer when you know the " +
            "company but not the person. Most lookups answer in seconds; a " +
            "slow mail server can take up to 3 minutes. When you already " +
            "know the person's name, pass it with the company domain to " +
            "anymailfinder#find-email/person.",
        docsUrl:
            "https://anymailfinder.com/email-finder-api/docs/find-decision-maker-email",
        categories: ["people-enrichment"],
        notes: [
            "2 credits, charged only when a decision maker with a verified " +
            "address is found. A miss, a blacklisted result and a person " +
            "already found through Monid's person or decision-maker search " +
            "within 30 days are free.",
            "`decision_maker_category` is a department, not a job title: " +
            "map a title to the nearest department first.",
            "A miss answers 200 with `email_status: not_found`, never a 404.",
        ],
    },
    request: { method: "POST", path: "/find-email/decision-maker" },
    input: {
        schema: {
            body: z.union([
                zFindDecisionMakerEmailBody.required({
                    domain: true,
                    decision_maker_category: true,
                }),
                zFindDecisionMakerEmailBody.required({
                    company_name: true,
                    decision_maker_category: true,
                }),
            ]).describe(
                "A company (domain or company_name) and one to five " +
                    "departments.",
            ),
        },
    },
    // Anymail Finder's 180 s for a slow mail server, run +10 s (provider.ts)
    timeouts: { requestMs: 180_000, runMs: 190_000 },
    usage: {
        /** 2 credits per decision maker found with a verified email (the
         *  discovery step and the verification together); a miss is a free
         *  200. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "decision makers found",
            description: "decision makers found with a verified email (a " +
                "miss or a 30-day repeat counts zero)",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** Found = `email_status` is `valid`, unless the receipt is an
         *  explicit 0 (a 30-day repeat). A missing receipt still counts:
         *  it is unknown, not free. The bill when the provider's
         *  `consolidate` does not claim the receipt; the cross-check
         *  (`usage.mismatch`) when it does. */
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(
                data.output,
                "$.email_status",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.credits_charged",
            );
            return {
                counts: {
                    RESULT: status === "valid" && charged !== 0 ? 1 : 0,
                },
            };
        },
    },
});
