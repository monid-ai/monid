import { defineEndpoint } from "@shared/core";
import {
    zThorNflAutopsyPathParams,
    zThorNflAutopsyQueryParams,
} from "./schema/inputs.ts";

/** `GET /v1/nfl/players/{id}/autopsy` — why each prop went over or under. */
export default defineEndpoint({
    meta: {
        displayName: "Thor NFL Prop Autopsy",
        summary:
            "Why each of an NFL player's recent props went over or under, and a clean hit rate.",
        description:
            "For each of an NFL player's recent graded props: the closing " +
            "line, what he did, his offense snap share against his usual " +
            "(his previous 4 games), the final score margin and one reason " +
            "— normal_snaps, extra_snaps, short_snaps, blowout, left_early " +
            "or no_snap_data. Also the record, a clean record counting only " +
            "the games he played his usual snaps, and the count by reason. " +
            "For the record alone, by window, use " +
            "thor#nfl/players/{id}/hit-rates.",
        docsUrl: "https://thor-api.com/docs",
        categories: ["sports-data"],
    },
    endpoint: "/nfl/players/{id}/autopsy",
    request: { method: "GET", path: "/v1/nfl/players/{id}/autopsy" },
    input: {
        schema: {
            pathParams: zThorNflAutopsyPathParams,
            queryParams: zThorNflAutopsyQueryParams,
        },
    },
});
