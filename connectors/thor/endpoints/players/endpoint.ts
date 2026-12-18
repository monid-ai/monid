import { defineEndpoint } from "@shared/core";
import { zThorPlayersQueryParams } from "./schema/inputs.ts";

/** `GET /v1/nba/players` — find NBA players and their Thor ids. */
export default defineEndpoint({
    meta: {
        displayName: "Thor NBA Player Search",
        summary:
            "Find NBA players by name and get the Thor ids the other endpoints take.",
        description: "Search NBA players by part of the name, or list a " +
            "team's roster, with each player's Thor id, team and position. " +
            "The other Thor endpoints also accept the name directly, so " +
            "use this to disambiguate or to page through a roster. Returns " +
            "no stats: use thor#nba/players/{id}/hit-rates or " +
            "thor#nba/players/{id}/autopsy for those.",
        docsUrl: "https://thor-api.nbabethor.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/players",
    request: { method: "GET", path: "/v1/nba/players" },
    input: { schema: { queryParams: zThorPlayersQueryParams } },
});
