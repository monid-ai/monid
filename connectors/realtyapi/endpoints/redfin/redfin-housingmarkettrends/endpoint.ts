import { defineEndpoint } from "@shared/core";
import { zRedfinHousingMarketTrendsQueryParams } from "./schema/inputs.ts";

/** GET redfin.realtyapi.io/housingMarketTrends — a place's monthly market
 *  trends. The identity is lowercase by rule, so it is declared (D22).
 *  Usage is the provider's 0|1 RESULT (no `sections` is 0). */
export default defineEndpoint({
    meta: {
        displayName: "Redfin Housing Market Trends",
        summary: "Get monthly housing market trends for a ZIP, city, " +
            "county or neighborhood from Redfin.",
        description: "Redfin's housing market series for one place: an " +
            "`overview` section (median sale price and homes sold) and a " +
            "`demand` section (median days on market and related demand " +
            "metrics), month by month with year-over-year change, going " +
            "back several years, for all homes or one property type. " +
            "Resolves the place itself (ZIP, city with state, county, " +
            "neighborhood, or a Redfin region id).",
        docsUrl: "https://www.realtyapi.io/api/redfin/housingmarkettrends",
        categories: ["real-estate"],
        notes: [
            'A place Redfin cannot match answers `status: "error"` with ' +
            "`no region found`; it is not billed.",
        ],
    },
    endpoint: "/redfin/housingmarkettrends",
    request: {
        method: "GET",
        path: "/housingMarketTrends",
        baseUrl: "https://redfin.realtyapi.io",
    },
    input: { schema: { queryParams: zRedfinHousingMarketTrendsQueryParams } },
});
