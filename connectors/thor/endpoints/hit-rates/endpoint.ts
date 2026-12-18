import { defineEndpoint } from "@shared/core";
import {
    zThorHitRatesPathParams,
    zThorHitRatesQueryParams,
} from "./schema/inputs.ts";

/** `GET /v1/nba/players/{id}/hit-rates` — record against the closing line. */
export default defineEndpoint({
    meta: {
        displayName: "Thor Hit Rates vs the Closing Line",
        summary:
            "How often an NBA player went over the consensus closing line, by market and window.",
        description: "For one NBA player: games, overs, unders, pushes, " +
            "over rate (pushes excluded) and the average margin against " +
            "the consensus closing line — the median of major US books' " +
            "last line before tip-off — over his last 5, 10 and 20 games " +
            "and the season, per prop market. Lines and prices are not " +
            "returned. To see which of those games were decided by minutes " +
            "(blowouts, foul trouble, early exits) rather than by the " +
            "player, use thor#nba/players/{id}/autopsy.",
        docsUrl: "https://thor-api.nbabethor.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/players/{id}/hit-rates",
    request: { method: "GET", path: "/v1/nba/players/{id}/hit-rates" },
    input: {
        schema: {
            pathParams: zThorHitRatesPathParams,
            queryParams: zThorHitRatesQueryParams,
        },
    },
});
