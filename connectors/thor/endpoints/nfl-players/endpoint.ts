import { defineEndpoint } from "@shared/core";
import { zThorNflPlayersQueryParams } from "./schema/inputs.ts";

/** `GET /v1/nfl/players` — find NFL players and their Thor ids. */
export default defineEndpoint({
    meta: {
        displayName: "Thor NFL Player Search",
        summary:
            "Find NFL players by name and get the Thor ids the other NFL endpoints take.",
        description:
            "Search NFL players by part of the name, or list a team's " +
            "roster, with each player's Thor id, team and position. The " +
            "other Thor NFL endpoints also accept the name directly, so use " +
            "this to disambiguate or to page through a roster. Returns no " +
            "stats: use thor#nfl/players/{id}/hit-rates or " +
            "thor#nfl/players/{id}/autopsy for those.",
        docsUrl: "https://thor-api.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nfl/players",
    request: { method: "GET", path: "/v1/nfl/players" },
    input: { schema: { queryParams: zThorNflPlayersQueryParams } },
});
