import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zIdealistaSearchQueryParams } from "./schema/inputs.ts";

/** GET /idealista/search — Idealista Property Search. */
export default defineEndpoint({
    meta: {
        displayName: "Idealista Property Search",
        summary:
            "Search Idealista listings in Spain, Italy and Portugal by location, operation and property type.",
        description:
            "Search Idealista, the leading property portal of Spain, Italy and Portugal, and get the listings as JSON with price, size, rooms, address, photos, advertiser and the portal's own element data, plus paging totals. Choose the country (es, it, pt, fr), the operation (sale or rent) and the property type (homes, new developments, rooms, offices and more), narrow by location id, a center point and distance or a shape, filter by price, size, rooms, advertiser type, auctions and occupation, and sort. Suited to Southern European market research and investment screening. For Germany use scrappa#immobilienscout24/search.",
        docsUrl: "https://scrappa.co/docs/idealista-api/idealista_search",
        categories: ["real-estate"],
        notes: [
            "`country`, `operation` and `property_type` are required. `location_id` is an Idealista location id such as `0-EU-ES-28` (Madrid province); the vendor's locations endpoints list them.",
            "Give at least one of `location_id`, `center` (with `distance`), `microsite_short_name` or `shape`; the vendor answers 422 without one.",
            "`max_items` is the page size (1-5, as the origin allows); `num_page` is the 1-based page.",
        ],
    },
    request: { method: "GET", path: "/idealista/search" },
    input: {
        schema: {
            queryParams: z.union([
                zIdealistaSearchQueryParams.required({ location_id: true }),
                zIdealistaSearchQueryParams.required({ center: true }),
                zIdealistaSearchQueryParams.required({
                    microsite_short_name: true,
                }),
                zIdealistaSearchQueryParams.required({ shape: true }),
            ]).describe(
                "Provide a location_id, a center (with distance), a microsite_short_name or a shape.",
            ),
        },
    },
});
