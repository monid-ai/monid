import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zFindCompanyEmailsBody } from "./schema/inputs.ts";

/** POST /find-email/company - the verified addresses at a company. */
export default defineEndpoint({
    meta: {
        displayName: "Find Company Emails",
        summary: "List up to 20 verified email addresses at a company, by " +
            "domain or company name.",
        description: "Collect the addresses known at one company, generic " +
            "mailboxes such as info@ or sales@ and employees' work " +
            "addresses, each checked live over SMTP. Returns up to 20 " +
            "emails, the verified subset in valid_emails, email_status and " +
            "the mail provider; addresses only, no names or titles. " +
            "Supports a company domain or name and an email_type filter: " +
            "any, generic or personal. Suited for finding a team inbox, " +
            "seeding outreach at a target account and learning a " +
            "company's address pattern. Most lookups answer in seconds; a " +
            "slow mail server can take up to 3 minutes. To reach one named " +
            "person at the company, pass the person's name with the same " +
            "domain to anymailfinder#find-email/person.",
        docsUrl:
            "https://anymailfinder.com/email-finder-api/docs/find-company-email",
        categories: ["people-enrichment"],
        notes: [
            "1 credit per search that returns verified addresses (up to " +
            "20), not per address. A miss, a blacklisted result and the " +
            "same company searched through Monid with the same email type " +
            "within 30 days are free.",
            "A miss answers 200 with `email_status: not_found` and empty " +
            "lists, never a 404.",
        ],
    },
    request: { method: "POST", path: "/find-email/company" },
    input: {
        schema: {
            body: z.union([
                zFindCompanyEmailsBody.required({ domain: true }),
                zFindCompanyEmailsBody.required({ company_name: true }),
            ]).describe(
                "A company (domain or company_name), optionally filtered " +
                    "by email_type.",
            ),
        },
    },
    // Anymail Finder's 180 s for a slow mail server, run +10 s (provider.ts)
    timeouts: { requestMs: 180_000, runMs: 190_000 },
    usage: {
        /** 1 credit per list that carries verified addresses, whatever
         *  their count (7, 14 and 20 all cost 1). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "lists with verified emails",
            description:
                "calls that returned at least one verified address (an " +
                "empty list or a 30-day repeat counts zero)",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** Found = `valid_emails` is a non-empty list, unless the receipt
         *  is an explicit 0 (a 30-day repeat). A missing receipt still
         *  counts: it is unknown, not free. The bill when the provider's
         *  `consolidate` does not claim the receipt; the cross-check
         *  (`usage.mismatch`) when it does. */
        evidence: ({ data, utils }) => {
            const valid = utils.json.optionalGet(
                data.output,
                "$.valid_emails",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.credits_charged",
            );
            return {
                counts: {
                    RESULT: Array.isArray(valid) && valid.length > 0 &&
                            charged !== 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});
