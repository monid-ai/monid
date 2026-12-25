import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_trends`: Google Trends. */
export default defineEndpoint({
    meta: {
        displayName: "Google Trends Data",
        summary:
            "Get Google Trends interest over time, interest by region and " +
            "related queries for keywords.",
        description:
            "Google Trends for up to five comma-separated terms: interest over " +
            "time (TIMESERIES), interest by region (GEO_MAP), related queries " +
            "and related topics, chosen by `data_type`. Set `geo` and `time` to " +
            "narrow the region and window.",
        docsUrl: "https://www.searchapi.io/docs/google-trends",
        categories: ["seo"],
        notes: [
            "`q` is required for GEO_MAP, and for TIMESERIES unless `cat` " +
            "is set to a category other than 0; RELATED_QUERIES and " +
            "RELATED_TOPICS take it optionally.",
        ],
    },
    endpoint: "/google/trends",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "google_trends" },
        }),
    },
});
