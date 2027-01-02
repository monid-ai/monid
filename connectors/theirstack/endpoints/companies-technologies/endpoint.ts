import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTechnographicsFilters } from "../../schema/company-keywords.ts";

/**
 * `POST /v1/companies/technologies` — the technologies one company uses,
 * read from the jobs it posts.
 *
 * BILLED PER LOOKUP THAT FINDS SOMETHING. TheirStack charges 3 credits
 * per company looked up, whatever the number of technologies, and nothing
 * when no technology comes back, so the evidence is 1 when `data` has a
 * row and 0 otherwise.
 */
export default defineEndpoint({
    meta: {
        displayName: "Company Tech Stack",
        summary:
            "List the technologies a company uses, with confidence, job mentions and first and last seen dates.",
        description: "List the technologies one company uses, from the " +
            "jobs it posts. Name the company by `company_domain`, " +
            "`company_name` or `company_linkedin_url`. Each row carries " +
            "the technology (slug, name, category), a confidence level " +
            "(`low`, `medium`, `high`), how many jobs mention it (in all " +
            "and in the last 7, 30 and 180 days), and the first and last " +
            "dates it was mentioned. Narrow it with " +
            "`keyword_slug_or`, a category, a confidence level or a " +
            "date window. 3 credits per company, whatever the number of " +
            "technologies; nothing when none is found. To find every " +
            "company using a technology, use " +
            "`theirstack#v1/companies/search` instead.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/companies/technographics_v1",
        categories: ["company-enrichment"],
        notes: [
            "Send at least one of `company_domain`, `company_name` or " +
            "`company_linkedin_url`; otherwise the call answers 422 and " +
            "charges nothing.",
        ],
    },
    request: { method: "POST", path: "/v1/companies/technologies" },
    input: { schema: { body: zTechnographicsFilters } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "company lookup",
            description:
                "a company lookup that found at least one technology (otherwise zero)",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.len(data.output, "$.data") > 0 ? 1 : 0,
            },
        }),
    },
});
