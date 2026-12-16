import { defineEndpoint } from "@shared/core";
import {
    zThorAutopsyPathParams,
    zThorAutopsyQueryParams,
} from "./schema/inputs.ts";

/** `GET /v1/nba/players/{id}/autopsy` — why each prop went over or under. */
export default defineEndpoint({
    meta: {
        displayName: "Thor Prop Autopsy",
        summary:
            "Why each of an NBA player's recent props went over or under, and a clean hit rate.",
        description: "For each of an NBA player's recent graded props: " +
            "the closing line, what he did, his minutes against his usual " +
            "(the average of his previous 10 games), fouls, the final " +
            "score margin, overtime, and one reason — normal_minutes, " +
            "extra_minutes, overtime, short_minutes, blowout, foul_trouble " +
            "or left_early. Also the record, a clean record counting only " +
            "the games he played his usual minutes, and the count by " +
            "reason. About a third of all NBA prop results are decided by " +
            "minutes, not by the player: in points props, blowout games " +
            "went over 28% of the time and extra-minutes games 67%. For a " +
            "whole night instead of one player, use thor#nba/autopsy.",
        docsUrl: "https://thor-api.nbabethor.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nba/players/{id}/autopsy",
    request: { method: "GET", path: "/v1/nba/players/{id}/autopsy" },
    input: {
        schema: {
            pathParams: zThorAutopsyPathParams,
            queryParams: zThorAutopsyQueryParams,
        },
    },
});
