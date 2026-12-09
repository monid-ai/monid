import { defineEndpoint } from "@shared/core";
import { zFacebookAdLibraryAdvertisersQueryParams } from "./schema/inputs.ts";

/** GET /facebook-ad-library/advertisers — Meta Ad Library Advertisers. */
export default defineEndpoint({
    meta: {
        displayName: "Meta Ad Library Advertisers",
        summary:
            "Look up advertiser pages in the Meta Ad Library by name: page ID, name, categories, likes and Instagram account.",
        description:
            "Look up the advertiser pages whose ads appear in the Meta Ad Library, by name or name fragment: numeric page ID, page name, alias, categories, like count, picture and the linked Instagram username and followers. Suited to turning a brand name into the page ID that scrappa#facebook-ad-library/search needs.",
        docsUrl:
            "https://scrappa.co/docs/facebook-ad-library-api/meta_ad_library_advertisers",
        categories: ["facebook", "company-enrichment"],
        notes: [
            "`query` is required. `country` is a two-letter code; `ad_type` narrows the ad category.",
        ],
    },
    request: { method: "GET", path: "/facebook-ad-library/advertisers" },
    input: {
        schema: {
            queryParams: zFacebookAdLibraryAdvertisersQueryParams,
        },
    },
});
