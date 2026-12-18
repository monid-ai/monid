import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_maps`: Google Maps search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Places",
        summary:
            "Search Google Maps and return places with address, rating and " +
            "opening hours.",
        description:
            "Search Google Maps and get places with name, address, rating, " +
            "review count, phone, website, opening hours, coordinates and " +
            "`data_id`. Pass `ll` (@lat,lng,zoom) to search around a point. " +
            "Feed a place's `data_id` to `searchapi#google/maps/reviews` for " +
            "its reviews.",
        docsUrl: "https://www.searchapi.io/docs/google-maps",
        categories: ["maps"],
    },
    endpoint: "/google/maps",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_maps`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "google_maps" },
        }),
    },
});
