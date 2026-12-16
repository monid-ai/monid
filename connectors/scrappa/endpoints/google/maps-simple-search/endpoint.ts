import { defineEndpoint } from "@shared/core";
import { zMapsSimpleSearchQueryParams } from "./schema/inputs.ts";

/** GET /maps/simple-search — Google Maps Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Search",
        summary:
            "Find places on Google Maps by text query and get rating, address, phone, website, hours and ids.",
        description:
            "Search Google Maps like a user typing into the search box and get the matching places as JSON. Each item carries name, business_id (the 0x...:0x... identifier the other Maps endpoints take), place_id, rating, review_count, full address and its parts, latitude and longitude, website, phone numbers, subtypes (categories), opening hours, current status, owner and sample photos. Query in plain words with the area in the text, such as 'coffee roasters in Berlin'. Pages through large result sets, up to 200 places per call. Suited to local lead lists, competitor mapping and finding the business_id for scrappa#maps/business-details and scrappa#maps/reviews. For a map-viewport search around coordinates use scrappa#maps/advanced-search.",
        docsUrl: "https://scrappa.co/docs/google-maps-api/simple_search",
        categories: ["maps"],
        notes: [
            "Put the area in the query text ('pizza in Munich'). For a search around exact coordinates use scrappa#maps/advanced-search.",
            "`limit` caps the places returned (1-200); `page` is 0-based. `fields` trims each item to a comma-separated list such as `name,rating,business_id`.",
            "A query that matches nothing answers 200 with an empty `items` array, and that empty page is charged one credit.",
            "The upstream is sometimes briefly unavailable and answers 503 with `retryable: true`; that response is free, so retry it.",
        ],
    },
    request: { method: "GET", path: "/maps/simple-search" },
    input: {
        schema: {
            queryParams: zMapsSimpleSearchQueryParams,
        },
    },
});
