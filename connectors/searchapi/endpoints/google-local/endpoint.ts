import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_local`: Google local results. */
export default defineEndpoint({
    meta: {
        displayName: "Google Local Business Results",
        summary:
            "Search Google's local results and return businesses with rating, " +
            "address and phone.",
        description:
            "Google's local results (the 'Places' list behind the local pack) " +
            "for a query and location: businesses with rating, reviews, " +
            "address, phone and hours. Use `searchapi#google/maps` when you " +
            "need coordinates or a place's `data_id` for reviews.",
        docsUrl: "https://www.searchapi.io/docs/google-local-api",
        categories: ["maps"],
    },
    endpoint: "/google/local",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_local`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "google_local" },
        }),
    },
});
