import { defineEndpoint } from "@shared/core";
import {
    zThorNflHitRatesPathParams,
    zThorNflHitRatesQueryParams,
} from "./schema/inputs.ts";

/** `GET /v1/nfl/players/{id}/hit-rates` — record against the closing line. */
export default defineEndpoint({
    meta: {
        displayName: "Thor NFL Hit Rates vs the Closing Line",
        summary:
            "How often an NFL player went over the consensus closing line, by market and window.",
        description:
            "For one NFL player: games, overs, unders, pushes, over rate " +
            "(pushes excluded) and the average margin against the consensus " +
            "closing line — the median of the books' last line before " +
            "kickoff — over his last 5 and 10 games and the season, for " +
            "receptions, receiving, rushing and passing yards and passing " +
            "touchdowns. Anytime touchdown comes as the share of games he " +
            "scored next to the average implied probability of the closing " +
            "price. Lines and prices are not returned. To see which games " +
            "were decided by his snaps, use thor#nfl/players/{id}/autopsy.",
        docsUrl: "https://thor-api.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nfl/players/{id}/hit-rates",
    request: { method: "GET", path: "/v1/nfl/players/{id}/hit-rates" },
    input: {
        schema: {
            pathParams: zThorNflHitRatesPathParams,
            queryParams: zThorNflHitRatesQueryParams,
        },
    },
});
