import { z } from "zod";
import { defineEndpoint } from "@shared/core";

const zLeaguesOutput = z.object({
    schema_version: z.literal("1.0"),
    generated_at_utc: z.string(),
    freshness_note: z.string(),
    registered_leagues_count: z.literal(10),
    public_leagues_count: z.literal(8),
    shadow_leagues_count: z.literal(2),
    leagues: z.array(
        z.object({
            code: z.enum(["E0", "E1", "I1", "I2", "D1", "T1", "E2", "E3"]),
            name: z.string(),
            country: z.string(),
            tier: z.enum(["GO", "PILOT"]),
            badge: z.enum(["GO", "Pilot · Building Track Record"]),
        }).passthrough(),
    ).length(8),
    active_markets: z.array(z.string()),
    market_status: z.object({
        moneyline_1x2: z.literal("active"),
        asian_handicap: z.literal("active_gated"),
        over_under_2_5: z.literal("disabled_legacy"),
        btts: z.literal("shadow_only"),
    }).passthrough(),
    pruned_markets_note: z.string(),
    data_policy: z.literal(
        "derived_probabilities_and_calibration_only_no_raw_third_party_odds",
    ),
}).passthrough();

export default defineEndpoint({
    meta: {
        displayName: "SALMO Leagues",
        summary:
            "Public league catalog, active market status, and validation tier metadata.",
        description:
            "Read-only catalog reporting 10 registered leagues, 8 public " +
            "active European football leagues (6 Core GO + 2 Pilot), and " +
            "2 shadow observation leagues without exposing internal shadow " +
            "identifiers (schema_version 1.0). Active public markets are " +
            "strictly Moneyline 1X2 and gated Asian Handicap; O/U 2.5 is " +
            "disabled/legacy and BTTS is shadow-only. Analytics-only: zero " +
            "raw third-party bookmaker odds and zero betting execution.",
    },
    request: { method: "GET", path: "/api/v1/leagues" },
    input: {
        schema: {
            queryParams: z.strictObject({}).optional(),
            pathParams: z.strictObject({}).optional(),
        },
    },
    output: {
        schema: zLeaguesOutput,
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "best_odds",
                "best_bookmaker",
                "sharp_open_odds",
                "sharp_close_odds",
                "bookmaker_offers",
            ]),
    },
});
