import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zDomainSearchQueryParams } from "./schema/inputs.ts";

/** GET /domain-search — one page of the addresses Tomba has for a company. */
export default defineEndpoint({
    meta: {
        displayName: "Find Domain Emails",
        summary:
            "List the email addresses Tomba has for a company domain, with names, titles, and verification status.",
        description: "Return the company behind a domain (name, location, " +
            "industry, size, revenue, social links, email pattern) and one " +
            "page of the email addresses Tomba has for it — each with first " +
            "and last name, job title, department, seniority, country, " +
            "LinkedIn, a 0-100 confidence score, verification status, and " +
            "the public pages it was found on. Filter by department, " +
            "country, and personal/generic type; paginate with page and " +
            "limit (meta.total is the total). Optionally add each person's " +
            "phone numbers with enrich_mobile. Suited for building outreach " +
            "lists and mapping a company's team. To size a domain first, " +
            "use /email-count; to verify an address, /email-verifier.",
        docsUrl: "https://docs.tomba.io/api/finder#domain-search",
        categories: ["people-enrichment"],
        notes: [
            "Charged 1 search credit per 10 addresses returned, rounded " +
            "up, whatever limit you send.",
            "Each phone number returned with enrich_mobile=true costs 5 " +
            "more search credits.",
            "A domain with no known addresses, or a webmail / disposable " +
            "domain such as gmail.com, returns 200 with an empty " +
            "`data.emails` and costs nothing.",
        ],
    },
    request: { method: "GET", path: "/domain-search" },
    input: {
        schema: {
            // `limit` REQUIRED at the binding (design D25): it is the
            // estimate's whole basis (vendor default 10), so the caller
            // states it. "domain or company" is the vendor's rule, bound
            // as a union (clay D13).
            queryParams: z.union([
                zDomainSearchQueryParams.required({
                    domain: true,
                    limit: true,
                }),
                zDomainSearchQueryParams.required({
                    company: true,
                    limit: true,
                }),
            ]).describe(
                "Provide domain or company, and the page size in limit.",
            ),
        },
    },
    usage: {
        /** Two lines, one pool (design D6): 1 search credit per started
         *  block of 10 RETURNED addresses, plus 5 per phone number
         *  returned. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                results: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "addresses returned",
                    description: "addresses returned, billed per started " +
                        "block of ten",
                    every: 10,
                    consumes: { credit: "search", amount: 1 },
                },
                phones: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "phone numbers",
                    description: "phone numbers returned (enrich_mobile=true)",
                    consumes: { credit: "search", amount: 5 },
                },
            },
        },
        /** The full requested page, with one phone number per address when
         *  enrich_mobile is set — what Tomba itself reserves. An address
         *  can carry more numbers; the vendor sets no upper bound. */
        estimate: ({ data }) => {
            const q = data.input.queryParams;
            return {
                counts: {
                    results: q.limit,
                    phones: q.enrich_mobile === true ? q.limit : 0,
                },
            };
        },
        /** Counts what came back: the addresses in `data.emails[]` and the
         *  numbers in each one's `phone_data`. No address, no charge. */
        evidence: ({ data, utils }) => {
            const emails = utils.json.optionalGet(data.output, "$.data.emails");
            if (!Array.isArray(emails)) {
                return { counts: { results: 0, phones: 0 } };
            }
            let phones = 0;
            for (const entry of emails) {
                if (
                    entry !== null && typeof entry === "object" &&
                    !Array.isArray(entry) && Array.isArray(entry.phone_data)
                ) {
                    phones += entry.phone_data.length;
                }
            }
            return { counts: { results: emails.length, phones } };
        },
    },
});
