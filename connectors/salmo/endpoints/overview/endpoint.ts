import { z } from "zod";
import { defineEndpoint } from "@shared/core";

const zOverviewOutput = z.object({
    schema_version: z.literal("1.0"),
    generated_at_utc: z.string(),
    freshness_note: z.string(),
    validation_gate: z.literal("150-200 settled picks"),
    name: z.literal("SALMO"),
    positioning: z.string(),
    validation_status: z.string(),
    endpoints: z.array(z.string()),
    docs_url: z.string(),
    ledger_url: z.string(),
    b2b_url: z.string(),
    redistribution_policy: z.literal(
        "derived_probabilities_and_calibration_only_no_raw_third_party_odds",
    ),
    discovery_tier: z.string(),
}).passthrough();

export default defineEndpoint({
    meta: {
        displayName: "SALMO Overview",
        summary:
            "Derived API overview, validation gate status, and documentation links.",
        description:
            "Read-only developer overview for SALMO quantitative sports " +
            "probability and prediction-market calibration analytics " +
            "(schema_version 1.0). Summarizes positioning, the $0/call free " +
            "discovery tier, the 150-200 settled picks validation gate, and " +
            "official documentation links without hardcoded live totals. " +
            "Analytics-only: zero raw third-party bookmaker odds and zero " +
            "betting execution.",
    },
    request: { method: "GET", path: "/api/v1/overview" },
    input: {
        schema: {
            queryParams: z.strictObject({}).optional(),
            pathParams: z.strictObject({}).optional(),
        },
    },
    output: {
        schema: zOverviewOutput,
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
