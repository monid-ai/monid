import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFacebookAdLibrarySearchAdsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook Ad Library Search Ads",
        summary:
            "Search the Facebook (Meta) Ad Library for ads by keyword or advertiser.",
        description:
            "Search the Facebook (Meta) Ad Library for ads by keyword or advertiser. Returns each ad's text, images and videos, page, start and end dates, and platforms (Facebook, Instagram).",
        notes: ["Returns 10 ads per page."],
        docsUrl: "https://tapline.sh/docs/facebook-ad-library",
        categories: ["facebook"],
    },
    endpoint: "/facebook/ad-library/ads",
    request: { method: "GET", path: "/v1/facebook/ad-library/ads" },
    input: {
        schema: {
            queryParams: z.union([
                zFacebookAdLibrarySearchAdsQueryParams.required({
                    query: true,
                }),
                zFacebookAdLibrarySearchAdsQueryParams.required({
                    page_id: true,
                }),
            ]),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 3 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["ads"];
            const body = data.output;
            let hit = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                for (const key of groups) {
                    const value = (body as Record<string, unknown>)[key];
                    if (Array.isArray(value) && value.length > 0) hit = 1;
                }
            }
            return { counts: { RESULT: hit } };
        },
    },
});
