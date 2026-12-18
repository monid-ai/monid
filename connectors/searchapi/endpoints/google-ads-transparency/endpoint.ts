import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_ads_transparency_center`: Google Ads Transparency. */
export default defineEndpoint({
    meta: {
        displayName: "Google Ads Transparency Center",
        summary: "List the ads an advertiser runs on Google, from the Ads " +
            "Transparency Center.",
        description:
            "List the ads an advertiser runs on Google (search, display, " +
            "YouTube) from the Ads Transparency Center, by advertiser domain or " +
            "id, with format, first and last shown dates and creative links. " +
            "Useful for competitor ad research.",
        docsUrl:
            "https://www.searchapi.io/docs/google-ads-transparency-center-api",
        categories: ["seo"],
    },
    endpoint: "/google/ads-transparency",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_ads_transparency_center`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_ads_transparency_center",
            },
        }),
    },
});
