import { defineEndpoint } from "@shared/core";
import { zMapsBusinessDetailsQueryParams } from "./schema/inputs.ts";

/** GET /maps/business-details — Google Maps Place Details. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Place Details",
        summary:
            "Get the full Google Maps profile of one place: contact data, hours, rating breakdown, categories and photos.",
        description:
            "Look up one place on Google Maps by its business_id or place_id and get the full profile as JSON: name, address, phone, website, coordinates, plus codes, opening hours per weekday and current status, rating and review count, the per-star review breakdown, categories, attributes (the `about` section), owner, booking and menu links and sample photos. Free of search ambiguity: it answers about exactly one place. Use scrappa#maps/simple-search to find the id, and scrappa#maps/reviews for the review texts.",
        docsUrl:
            "https://scrappa.co/docs/google-maps-api/google_business_details",
        categories: ["maps", "company-enrichment"],
        notes: [
            "`business_id` is the google_id (`0x...:0x...`) or place_id (`ChIJ...`) from scrappa#maps/simple-search.",
            "`review_count` and `reviews_per_rating` count Google's own reviews and exclude syndicated ones.",
        ],
    },
    request: { method: "GET", path: "/maps/business-details" },
    input: {
        schema: {
            queryParams: zMapsBusinessDetailsQueryParams,
        },
    },
});
