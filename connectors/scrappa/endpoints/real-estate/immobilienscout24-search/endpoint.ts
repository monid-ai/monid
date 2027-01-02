import { defineEndpoint } from "@shared/core";
import { zImmobilienscout24SearchQueryParams } from "./schema/inputs.ts";

/** GET /immobilienscout24/search — ImmoScout24 Property Search. */
export default defineEndpoint({
    meta: {
        displayName: "ImmoScout24 Property Search",
        summary:
            "Search ImmoScout24 (Germany) for apartments and houses to rent or buy by location, price, rooms and size.",
        description:
            "Search ImmoScout24, Germany's largest property portal, and get the listings as JSON: id, title, price and formatted price, rooms, living area in square meters, address, coordinates, image, URL, whether the listing is from a private seller and the publish date, with total result count and page counts. Filter by apartment or house, rent or buy, price, rooms and size ranges, and paginate. Suited to market analysis, price benchmarks and property alerts. For the other big German portal use scrappa#immowelt/search; for Spain, Italy and Portugal use scrappa#idealista/search.",
        docsUrl:
            "https://scrappa.co/docs/immobilienscout24-api/immobilienscout24_search",
        categories: ["real-estate"],
        notes: [
            "`location` is a city, district or postal code in Germany, such as `Berlin`. `type` is one of apartment-rent, apartment-buy, house-rent, house-buy.",
            "`per_page` sets the listings per page; paginate with `page`.",
        ],
    },
    request: { method: "GET", path: "/immobilienscout24/search" },
    input: {
        schema: {
            queryParams: zImmobilienscout24SearchQueryParams,
        },
    },
});
