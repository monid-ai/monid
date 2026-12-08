import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompanySearchFilters } from "../../schema/company-search.ts";

/**
 * `POST /v1/companies/search/count` — how many companies match a company
 * search, without returning any company.
 *
 * BILLED ONCE WHEN ANYTHING MATCHES. TheirStack charges 1 credit when at
 * least one company matches, whatever the total, and nothing when none
 * does, so the evidence is 1 when `count` is above zero and 0 otherwise.
 */
export default defineEndpoint({
    meta: {
        displayName: "Count Companies",
        summary:
            "Count the companies that match a company search, without paying for the records.",
        description: "Count the companies that match a company search, " +
            "without returning any company. It takes the same filters as " +
            "`theirstack#v1/companies/search` (technologies, hiring, " +
            "industry, size, country, funding), so an agent can size a " +
            "market before paying 3 credits a company. Answers `count`. " +
            "1 credit when at least one company matches, whatever the " +
            "total; nothing when none does.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/companies/count_companies_v1",
        categories: ["company-enrichment"],
    },
    request: { method: "POST", path: "/v1/companies/search/count" },
    input: { schema: { body: zCompanySearchFilters } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "count",
            description:
                "a count that matched at least one company (otherwise zero)",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const total = utils.json.optionalGet(data.output, "$.count");
            return {
                counts: {
                    RESULT: typeof total === "number" && total > 0 ? 1 : 0,
                },
            };
        },
    },
});
