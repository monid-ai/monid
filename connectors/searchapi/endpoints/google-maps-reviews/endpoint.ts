import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_maps_reviews`: Google Maps reviews. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Reviews",
        summary:
            "List a Google Maps place's reviews with rating, text and date.",
        description:
            "List the reviews of one Google Maps place, with rating, text, date " +
            "and reviewer. Identify the place by `data_id` or `place_id` from " +
            "`searchapi#google/maps`; sort by newest, most relevant or rating, " +
            "and page with `next_page_token`.",
        docsUrl: "https://www.searchapi.io/docs/google-maps-reviews",
        categories: ["maps"],
    },
    endpoint: "/google/maps/reviews",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_maps_reviews`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_maps_reviews",
            },
        }),
    },
});
