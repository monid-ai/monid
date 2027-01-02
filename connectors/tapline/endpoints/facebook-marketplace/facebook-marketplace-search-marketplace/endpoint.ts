import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFacebookMarketplaceSearchMarketplaceQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook Marketplace Search Marketplace",
        summary:
            "Search Facebook Marketplace listings for sale near a location.",
        description:
            "Search Facebook Marketplace listings for sale near a location by keyword. Returns each listing's title, price, photos, location and seller.",
        notes: [
            "A page can come back empty with a `next_cursor`; keep paging.",
        ],
        docsUrl: "https://tapline.sh/docs/facebook-marketplace",
        categories: ["facebook"],
    },
    endpoint: "/facebook/marketplace/listings",
    request: { method: "GET", path: "/v1/facebook/marketplace/listings" },
    input: {
        schema: {
            queryParams: zFacebookMarketplaceSearchMarketplaceQueryParams,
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
            const groups = [
                "listings",
                "related_categories",
                "popular_searches",
            ];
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
