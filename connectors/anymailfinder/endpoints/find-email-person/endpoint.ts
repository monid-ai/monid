import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zFindPersonEmailBody } from "./schema/inputs.ts";

/** POST /find-email/person - one person's verified work email. */
export default defineEndpoint({
    meta: {
        displayName: "Find Person Email",
        summary: "Find a person's verified work email from their name and " +
            "company, or a LinkedIn URL.",
        description: "Resolve one person at a company into their work " +
            "email, checked live over SMTP before it is returned, " +
            "catch-all domains included. Returns valid_email (set only " +
            "when verified), email, email_status (valid, not_found or " +
            "blacklisted), the mail provider (mx_domain, mx_host), and the " +
            "person's full name, company and job title. Supports a full " +
            "name or a first and last name with a company domain or name, " +
            "or a LinkedIn profile URL alone. Suited for completing a known " +
            "contact into a deliverable address, outreach list building " +
            "and CRM enrichment. Most lookups answer in seconds; a slow " +
            "mail server can take up to 3 minutes. When you know the " +
            "company but not the person, pass the company and a department " +
            "such as ceo or sales to anymailfinder#find-email/decision-maker.",
        docsUrl:
            "https://anymailfinder.com/email-finder-api/docs/find-person-email",
        categories: ["people-enrichment"],
        notes: [
            "1 credit, charged only when a verified address is found. A " +
            "miss, a blacklisted result and a person already found through " +
            "Monid's person or decision-maker search within 30 days are " +
            "free.",
            "Without `linkedin_url`, `person_full_name` and " +
            "`person_company_name` only echo your input and " +
            "`person_job_title` is null. Send `linkedin_url` to get the " +
            "name, company and title from the profile.",
            "A miss answers 200 with `email_status: not_found`, never a 404.",
        ],
    },
    request: { method: "POST", path: "/find-email/person" },
    input: {
        schema: {
            // the vendor's rules - a company AND a person name, unless
            // linkedin_url carries both - as one union (clay D13)
            body: z.union([
                zFindPersonEmailBody.required({ linkedin_url: true }),
                zFindPersonEmailBody.required({
                    domain: true,
                    full_name: true,
                }),
                zFindPersonEmailBody.required({
                    domain: true,
                    first_name: true,
                    last_name: true,
                }),
                zFindPersonEmailBody.required({
                    company_name: true,
                    full_name: true,
                }),
                zFindPersonEmailBody.required({
                    company_name: true,
                    first_name: true,
                    last_name: true,
                }),
            ]).describe(
                "Identify the person (full_name, or first_name + " +
                    "last_name) at a company (domain or company_name), or " +
                    "send linkedin_url alone.",
            ),
        },
    },
    // Anymail Finder's 180 s for a slow mail server, run +10 s (provider.ts)
    timeouts: { requestMs: 180_000, runMs: 190_000 },
    usage: {
        /** 1 credit per verified address found; a miss (`not_found`,
         *  `blacklisted`, any other status) is a free 200. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "verified emails found",
            description: "verified addresses found (a miss or a 30-day " +
                "repeat counts zero)",
            consumes: { credit: "default", amount: 1 },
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
