import { defineEndpoint } from "@shared/core";
import { zImmoweltSearchQueryParams } from "./schema/inputs.ts";

/** GET /immowelt/search — Immowelt Property Search. */
export default defineEndpoint({
    meta: {
        displayName: "Immowelt Property Search",
        summary:
            "Search Immowelt (Germany) for apartments and houses to rent or buy by location, price, rooms and size.",
        description:
            "Search Immowelt, a major German property portal, and get the listings as JSON: id, title, price, rooms (and the upper bound for projects), living area, address, coordinates, image, URL, private-seller flag and publish date, with totals and page counts. Same filters as the ImmoScout24 search: apartment or house, rent or buy, price, rooms and size ranges. Run both to cover the German market. Suited to price benchmarks and listing alerts. See scrappa#immobilienscout24/search.",
        docsUrl: "https://scrappa.co/docs/immowelt-api/immowelt_search",
        categories: ["real-estate"],
        notes: [
            "`location` is a city, district or postal code in Germany. `type` is one of apartment-rent, apartment-buy, house-rent, house-buy.",
            "A `*_max` value must not be below its `*_min` (`price`, `rooms`, `size`); the vendor answers 422.",
        ],
    },
    request: { method: "GET", path: "/immowelt/search" },
    input: {
        schema: {
            queryParams: zImmoweltSearchQueryParams,
        },
    },
});
