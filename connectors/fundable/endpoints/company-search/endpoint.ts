import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompanySearchQueryParams } from "./schema/inputs.ts";

/** GET /company/search — one charge per search with matches. */
export default defineEndpoint({
    meta: {
        displayName: "Look Up Company",
        summary: "Search for a company by name, domain, LinkedIn, or " +
            "Crunchbase.",
        description: "Resolve a company from a fuzzy name, a domain, a " +
            "LinkedIn URL, or a Crunchbase URL (exactly one) into Fundable " +
            "identity fields. Returns up to ten candidates with id, name, " +
            "guru_permalink, short_description, domain, LinkedIn and " +
            "Crunchbase links, and a relevance_score. Searches with matches " +
            "cost 0.1 credit. Suited as the first step " +
            "before the company, company-deals, or investor-filter " +
            "endpoints that need a UUID.",
        docsUrl: "https://docs.tryfundable.ai/api-reference/companies/search",
        categories: ["funding-data", "company-enrichment"],
    },
    request: { method: "GET", path: "/company/search" },
    input: { schema: { queryParams: zCompanySearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "search with matches",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const matches = utils.json.optionalGet(
                data.output,
                "$.data.companies",
            );
            return {
                counts: {
                    RESULT: Array.isArray(matches) && matches.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});
