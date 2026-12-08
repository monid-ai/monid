import { defineEndpoint } from "@shared/core";
import { zGoogleHotelsSearchQueryParams } from "./schema/inputs.ts";

/** GET /google-hotels/search — Google Hotels Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Hotels Search",
        summary:
            "Search hotels and vacation rentals on Google Hotels with nightly and total prices, ratings and amenities.",
        description:
            "Search Google Hotels for a destination, hotel name or area and a stay (check-in and check-out dates, adults, children) and get the properties as JSON: name, hotel class, overall and location rating, review count and breakdown, nightly rate and total rate with currency, prices per booking provider, amenities, check-in and check-out times, nearby places, images and a property_token. Filter by price range, star class, minimum rating, free cancellation, amenities, brands, property types, bedrooms and bathrooms, include vacation rentals and sort by price or rating. Paginate with the next_page_token in the output. Suited to hotel price comparison and rate monitoring.",
        docsUrl:
            "https://scrappa.co/docs/google-hotels-api/google_hotels_search",
        categories: ["hotels"],
        notes: [
            "`q`, `check_in_date` and `check_out_date` (YYYY-MM-DD) are required.",
            "Page with `next_page_token` from the previous output. `property_token` narrows to one property from an earlier result.",
            "List filters (`amenities[]`, `property_types[]`, `brands[]`, `children_ages[]`) go in with a repeated key; the numeric codes are Google's own.",
        ],
    },
    request: { method: "GET", path: "/google-hotels/search" },
    input: {
        schema: {
            queryParams: zGoogleHotelsSearchQueryParams,
        },
    },
});
