import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zFacebookAdLibrarySearchQueryParams } from "./schema/inputs.ts";

/** GET /facebook-ad-library/search — Meta Ad Library Search. */
export default defineEndpoint({
    meta: {
        displayName: "Meta Ad Library Search",
        summary:
            "Search the public Meta Ad Library by keyword or advertiser page: ad text, creative, platforms, dates and reach.",
        description:
            "Search the ads that Meta publishes in its public ad transparency library, by keyword or by advertiser page ID, with filters for country, ad category, media type, active status, platforms, start date and keyword match. Each ad has the archive ID, advertiser page, text, title, call to action, link, images, videos, platforms, delivery dates and, where Meta discloses them, spend and reach. Suited to competitor ad research and ad monitoring. Find an advertiser's page ID with scrappa#facebook-ad-library/advertisers.",
        docsUrl:
            "https://scrappa.co/docs/facebook-ad-library-api/meta_ad_library_search",
        categories: ["facebook"],
        notes: [
            "Send `query` or `page_id` (one of the two is required). `country` is a two-letter code. `ad_type`, `media_type`, `active_status` and `search_type` take the values in the schema. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page.",
            "`search_type` applies to keyword search only. `sort_data[mode]` and `sort_data[direction]` set the order; without them Meta orders by total impressions. `include_total` adds `total_results` on the first page only.",
            "Spend and reach are only filled for political and issue ads and for EU and UK reach; other ads leave them null.",
        ],
    },
    request: { method: "GET", path: "/facebook-ad-library/search" },
    input: {
        schema: {
            queryParams: z.union([
                zFacebookAdLibrarySearchQueryParams.required({ query: true }),
                zFacebookAdLibrarySearchQueryParams.required({ page_id: true }),
            ]).describe("Provide at least one of query or page_id."),
        },
    },
});
