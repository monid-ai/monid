import { defineEndpoint } from "@shared/core";
import { zKununuReviewsQueryParams } from "./schema/inputs.ts";

/** GET /kununu/reviews — Kununu Employer Reviews. */
export default defineEndpoint({
    meta: {
        displayName: "Kununu Employer Reviews",
        summary:
            "Get employee and candidate reviews of a company on Kununu (DACH): scores, pros, cons and employer replies.",
        description:
            "Get the reviews of an employer from Kununu, the leading employer-review site in Germany, Austria and Switzerland, as JSON: title, overall score, creation date, the review text sections (pros, cons, suggestions), position and department, the employer's responses and reactions. Choose employee or candidate reviews, sort by newest, oldest, best or worst, and filter by score band, recommendation, job status, position, department and date. Suited to employer branding, HR benchmarking and due diligence. Find the company slug with scrappa#kununu/search.",
        docsUrl: "https://scrappa.co/docs/kununu-api/kununu_reviews",
        categories: ["company-reviews", "jobs"],
        notes: [
            "`country` (`de`, `at` or `ch`) and `company_slug` (the slug in the Kununu URL, such as `zalando`) are required. Get the slug from scrappa#kununu/search. `company_id` (the company UUID from the search) is optional; the vendor resolves it from the slug.",
            "Filters with a `[]` suffix (`score_filters[]`, `position_filters[]`, ...) repeat the key to pass several values.",
            "Reviews are public posts; the reviewer is anonymous apart from position and department.",
        ],
    },
    request: { method: "GET", path: "/kununu/reviews" },
    input: {
        schema: {
            queryParams: zKununuReviewsQueryParams,
        },
    },
});
