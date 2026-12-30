import { defineEndpoint } from "@shared/core";
import { zThorMinutesQueryParams } from "./schema/inputs.ts";

/** `GET /v1/nba/minutes` — tonight's minutes, before tip-off. */
export default defineEndpoint({
    meta: {
        displayName: "Thor NBA Minutes Forecast",
        summary:
            "Tonight's minutes forecast for every player on an NBA slate, with a range and a risk.",
        description: "For every player on an NBA slate (tonight by default): " +
            "expected minutes with an 80% range, his usual minutes (last " +
            "10) and recent ones, his status in the injury report, the " +
            "teammates out and the minutes they free, tonight's blowout " +
            "probability, how often he fouls out, how often his props were " +
            "decided by minutes, and a minutes_risk of low, medium or high. " +
            "About a third of NBA prop results are decided by minutes. " +
            "Every forecast is frozen 90 minutes before tip-off and graded " +
            "in public at https://thor-api.com/track-record/minutes. A full " +
            "slate is hundreds of rows: pass team_id or player_id for " +
            "fewer. For why past props went over or under, use " +
            "thor#nba/players/{id}/autopsy.",
        docsUrl: "https://thor-api.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/minutes",
    request: { method: "GET", path: "/v1/nba/minutes" },
    input: { schema: { queryParams: zThorMinutesQueryParams } },
});
