import { defineEndpoint } from "@shared/core";
import { zThorNightAutopsyQueryParams } from "./schema/inputs.ts";

/** `GET /v1/nba/autopsy` — one night's props and why each went over or under. */
export default defineEndpoint({
    meta: {
        displayName: "Thor Night Autopsy",
        summary:
            "Every graded NBA prop of one night and why it went over or under.",
        description: "Every NBA prop graded against the closing line on " +
            "one night, with each player's minutes against his usual, " +
            "fouls, the final margin, overtime and the reason, the results " +
            "decided by minutes (blowouts, foul trouble, early exits, " +
            "overtime) first, plus a count of overs and unders by reason. " +
            "The latest graded night when no date is given. For one " +
            "player's history, use thor#nba/players/{id}/autopsy.",
        docsUrl: "https://thor-api.nbabethor.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/autopsy",
    request: { method: "GET", path: "/v1/nba/autopsy" },
    input: { schema: { queryParams: zThorNightAutopsyQueryParams } },
});
