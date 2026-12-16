import { defineEndpoint } from "@shared/core";
import { zTrustpilotCompanyDetailsQueryParams } from "./schema/inputs.ts";

/** GET /trustpilot/company-details — Trustpilot Company Details. */
export default defineEndpoint({
    meta: {
        displayName: "Trustpilot Company Details",
        summary:
            "Get a company's Trustpilot profile: TrustScore, rating distribution, location, categories and contact data.",
        description:
            "Get the Trustpilot profile of one company by domain: basic info, the TrustScore and star rating with the count of reviews per star, location, categories, contact channels and social links. A lighter call than the reviews when you only need the score. Use scrappa#trustpilot/company-reviews for the review texts.",
        docsUrl:
            "https://scrappa.co/docs/trustpilot-api/trustpilot_company_details",
        categories: ["company-reviews", "company-enrichment"],
        notes: [
            "`company_domain` is the domain Trustpilot lists the company under, such as `zalando.de`.",
        ],
    },
    request: { method: "GET", path: "/trustpilot/company-details" },
    input: {
        schema: {
            queryParams: zTrustpilotCompanyDetailsQueryParams,
        },
    },
});
