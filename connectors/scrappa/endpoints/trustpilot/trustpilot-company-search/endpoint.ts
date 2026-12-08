import { defineEndpoint } from "@shared/core";
import { zTrustpilotCompanySearchQueryParams } from "./schema/inputs.ts";

/** GET /trustpilot/company-search — Trustpilot Company Search. */
export default defineEndpoint({
    meta: {
        displayName: "Trustpilot Company Search",
        summary:
            "Search Trustpilot for companies by name or category and get TrustScore, review count and location.",
        description:
            "Search Trustpilot for companies matching a query and get the business units with id, display name, identifying name (the domain), stars, TrustScore, number of reviews, location, contact data and categories, plus the matching categories. Filter by country, minimum rating and minimum review count and paginate with page. Suited to competitor lists, finding the exact company before pulling its reviews, and market scans. Use the identifying name with scrappa#trustpilot/company-reviews or scrappa#trustpilot/company-details.",
        docsUrl:
            "https://scrappa.co/docs/trustpilot-api/trustpilot_company_search",
        categories: ["company-reviews"],
        notes: [
            "`min_rating` is one of any, 3, 4, 4.5; `min_review_count` one of any, 25, 50, 100, 250, 500.",
        ],
    },
    request: { method: "GET", path: "/trustpilot/company-search" },
    input: {
        schema: {
            queryParams: zTrustpilotCompanySearchQueryParams,
        },
    },
});
