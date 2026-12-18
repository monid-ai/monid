import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInvestorSearchQueryParams } from "./schema/inputs.ts";

/** GET /investor/search — one charge per search with matches. */
export default defineEndpoint({
    meta: {
        displayName: "Look Up Investor",
        summary: "Search for an investor by name, domain, LinkedIn, or " +
            "Crunchbase.",
        description: "Resolve a VC firm or institutional investor from a " +
            "fuzzy name, a domain, a LinkedIn URL, or a Crunchbase URL " +
            "(exactly one) into Fundable identity fields. Returns " +
            "candidates with id, name, guru_permalink, description, " +
            "domain, website, LinkedIn and Crunchbase links, and a " +
            "relevance_score (1 for identifier matches). Searches with " +
            "matches cost 0.1 credit. Suited as the first step before the " +
            "investor profile, investor deals, or " +
            "investor-id filters that need a UUID.",
        docsUrl: "https://docs.tryfundable.ai/api-reference/investors/search",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/investor/search" },
    input: { schema: { queryParams: zInvestorSearchQueryParams } },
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
                "$.data.investors",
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
