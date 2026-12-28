import { z } from "zod";
import { defineProvider, UsageModelKind } from "@shared/core";

export default defineProvider({
    name: "salmo",
    meta: {
        displayName: "SALMO Quantitative Intelligence",
        summary:
            "Free read-only sports probability calibration and validation metadata.",
        description:
            "Analytics-only derived calibration outputs for prediction-market " +
            "research: aggregate forward-validation proof, league coverage, " +
            "and API overview metadata. Primary Pinnacle CLV and secondary " +
            "Betfair Exchange CLV remain strictly separate (blended: false). " +
            "No raw third-party bookmaker odds, no pending selections, no " +
            "betting execution, and no financial advice. Forward validation " +
            "is ongoing toward 150-200 settled picks; refer to /api/v1/proof " +
            "for live metrics.",
        homepageUrl: "https://salmo.dev",
        docsUrl: "https://salmo.dev/en/api-docs",
        categories: ["prediction-markets"],
        notes: [
            "OpenAPI 3.1 contract: https://salmo.dev/openapi.json.",
            "Public upstream endpoints require no vendor API key and are $0/call (FREE).",
            "Rate limit: 60 requests/minute per client IP (HTTP 429 with Retry-After).",
            "Analytics-only: zero raw third-party bookmaker odds and zero betting execution.",
            "Hosted credential provisioning for empty-schema no-key providers remains subject to maintainer review.",
        ],
    },
    request: { baseUrl: "https://salmo.dev" },
    auth: {
        credentials: z.strictObject({}),
        inject: ({ data }) => data.request,
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
});
