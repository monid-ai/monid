import { defineEndpoint } from "@shared/core";
import { zTrustpilotCompanyReviewsQueryParams } from "./schema/inputs.ts";

/** GET /trustpilot/company-reviews — Trustpilot Company Reviews. */
export default defineEndpoint({
    meta: {
        displayName: "Trustpilot Company Reviews",
        summary:
            "Get the reviews of a company on Trustpilot with rating, title, text, date, reply and the company's TrustScore.",
        description:
            "Get a company's Trustpilot review page as JSON by its domain: the business unit (display name, TrustScore, stars, review counts, categories, claimed and verified status) and the reviews with id, rating, title, text, dates, language, likes, reviewer, verification label and the company's reply. Filter by star rating, verified reviews, reviews with replies, language and posting date, search inside the reviews and sort by recency. Page through with page and per_page. Suited to reputation monitoring and customer-voice research. Find the domain with scrappa#trustpilot/company-search.",
        docsUrl:
            "https://scrappa.co/docs/trustpilot-api/trustpilot_company_reviews",
        categories: ["company-reviews"],
        notes: [
            "`company_domain` is the domain Trustpilot lists the company under, such as `zalando.de`.",
            "`rating` takes the star values to keep (for example `1,2`). `locale` picks the Trustpilot site language such as `de-DE`.",
            "Reviews are public posts with the reviewer's display name; do not treat them as contact data.",
        ],
    },
    request: { method: "GET", path: "/trustpilot/company-reviews" },
    input: {
        schema: {
            queryParams: zTrustpilotCompanyReviewsQueryParams,
        },
    },
});
