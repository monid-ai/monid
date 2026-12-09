import { defineEndpoint } from "@shared/core";
import { zKununuSearchQueryParams } from "./schema/inputs.ts";

/** GET /kununu/search — Kununu Company Search. */
export default defineEndpoint({
    meta: {
        displayName: "Kununu Company Search",
        summary:
            "Search Kununu for employers in Germany, Austria and Switzerland with score, review count and open jobs.",
        description:
            "Search Kununu for companies by name and get the matches as JSON: id, name, slug, URL, logo, industry, city and country, overall rating, number of reviews, open job count, top-company flag and benefits. Restrict by country (de, at, ch) and industry, and paginate with offset. Suited to finding the right employer before pulling its reviews with scrappa#kununu/reviews, and to employer-brand scans.",
        docsUrl: "https://scrappa.co/docs/kununu-api/kununu_search",
        categories: ["company-reviews", "jobs"],
        notes: [
            "`countries[]` takes `de`, `at` and `ch` and repeats the key to pass several countries.",
        ],
    },
    request: { method: "GET", path: "/kununu/search" },
    input: {
        schema: {
            queryParams: zKununuSearchQueryParams,
        },
    },
});
