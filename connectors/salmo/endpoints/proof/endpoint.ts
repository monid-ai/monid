import { z } from "zod";
import { defineEndpoint } from "@shared/core";

const zBenchmark = z.object({
    matched_count: z.number().int().min(0).nullable(),
    settled_count: z.number().int().min(0).nullable(),
    coverage_ratio: z.number().min(0).max(1).nullable(),
    blended: z.literal(false),
    mean_clv_pct: z.number().nullable(),
    median_clv_pct: z.number().nullable(),
    beat_close_pct: z.number().nullable(),
    std_error_pct: z.number().nullable(),
    ci_95: z.tuple([z.number(), z.number()]).nullable(),
}).passthrough();

const zAuditCount = z.object({
    batches: z.number().int().min(0).nullable(),
    picks: z.number().int().min(0).nullable(),
}).passthrough();

const zProofOutput = z.object({
    schema_version: z.literal("1.0"),
    generated_at_utc: z.string(),
    freshness_note: z.string(),
    as_of_utc: z.string(),
    validation_gate: z.literal("150-200 settled picks"),
    settled_picks: z.number().int().min(0).nullable(),
    pending_picks: z.number().int().min(0).nullable(),
    primary_pinnacle_clv: zBenchmark,
    secondary_bfe_clv: zBenchmark,
    sharp_clv_coverage: z.object({
        blended: z.literal(false),
    }).passthrough(),
    brier_score: z.number().min(0).max(1).nullable(),
    brier_n: z.number().int().min(0).nullable(),
    market_breakdown: z.array(
        z.object({
            market: z.enum(["Moneyline", "Asian Handicap"]),
            settled_picks: z.number().int().min(0).nullable(),
            mean_clv_pct: z.number().nullable(),
        }).passthrough(),
    ),
    chain_seal_audit: z.object({
        pre_kickoff: zAuditCount,
        post_kickoff: zAuditCount,
        failed: zAuditCount,
        not_configured: zAuditCount,
        not_confirmed_pre_kickoff: zAuditCount,
    }).passthrough(),
    data_policy: z.literal(
        "derived_probabilities_and_calibration_only_no_raw_third_party_odds",
    ),
}).passthrough();

export default defineEndpoint({
    meta: {
        displayName: "SALMO Proof",
        summary:
            "Aggregate calibration proof with unblended Pinnacle and Betfair Exchange CLV.",
        description:
            "Read-only aggregate forward-validation proof across 8 public " +
            "European football leagues (schema_version 1.0). Primary Pinnacle " +
            "CLV and secondary Betfair Exchange CLV remain strictly separate " +
            "(blended: false) with coverage_ratio and 95% CI where available. " +
            "Analytics-only: zero raw third-party bookmaker odds, zero " +
            "pending selections, and zero betting execution. Null means " +
            "unavailable; statistical samples remain preliminary before the " +
            "150-200 settled picks validation gate clears.",
    },
    request: { method: "GET", path: "/api/v1/proof" },
    input: {
        schema: {
            queryParams: z.strictObject({}).optional(),
            pathParams: z.strictObject({}).optional(),
        },
    },
    output: {
        schema: zProofOutput,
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
