import { z } from "zod";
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
        notes: [
            "Pass at least one of `advertiser_id` or `domain`; a request " +
            "with neither is rejected before the wire.",
        ],
    },
    endpoint: "/google/ads-transparency",
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            // the selector alternatives compile to anyOf (D4)
            queryParams: z.union([
                zQuery.required({ advertiser_id: true }),
                zQuery.required({ domain: true }),
            ]),
        },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_ads_transparency_center",
            },
        }),
    },
});
