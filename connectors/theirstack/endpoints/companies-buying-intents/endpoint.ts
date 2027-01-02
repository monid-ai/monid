import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTechnographicsFilters } from "../../schema/company-keywords.ts";

/**
 * `POST /v1/companies/buying_intents` — the buying-intent topics one
 * company's jobs mention.
 *
 * BILLED PER LOOKUP THAT FINDS SOMETHING. TheirStack charges 3 credits
 * per company looked up, whatever the number of topics, and nothing when
 * no topic comes back, so the evidence is 1 when `data` has a row and 0
 * otherwise.
 */
export default defineEndpoint({
    meta: {
        displayName: "Company Buying Intents",
        summary:
            "List the buying-intent topics a company's jobs mention, with confidence, job mentions and first and last seen dates.",
        description: "List the buying-intent topics detected for one " +
            "company from the jobs it posts: the regulations, strategic " +
            "initiatives, risks, products and operational activities its " +
            "jobs talk about. Name the company by " +
            "`company_domain`, `company_name` or `company_linkedin_url`. " +
            "Each topic carries its slug, name and category, a confidence " +
            "level (`low`, `medium`, `high`), how many jobs mention it, " +
            "and the first and last dates it was mentioned. 3 credits per " +
            "company, whatever the number of topics; nothing when none is " +
            "found. For the company's technologies, use " +
            "`theirstack#v1/companies/technologies`.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/companies/buying_intents_v1",
        categories: ["company-enrichment"],
        notes: [
            "Send at least one of `company_domain`, `company_name` or " +
            "`company_linkedin_url`; otherwise the call answers 422 and " +
            "charges nothing.",
        ],
    },
    request: { method: "POST", path: "/v1/companies/buying_intents" },
    input: { schema: { body: zTechnographicsFilters } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "company lookup",
            description:
                "a company lookup that found at least one topic (otherwise zero)",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.len(data.output, "$.data") > 0 ? 1 : 0,
            },
        }),
    },
});
