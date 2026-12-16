import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDoctorPreflightQueryParams } from "./schema/inputs.ts";

/**
 * x402 Doctor preflight — `GET https://x402-doctor.fizzl.eu/api/v1/preflight`.
 *
 * $0.001 per check (the x402 price, openapi.json 2026-12-16). Flat model:
 * estimate and evidence are compiler-synthesized.
 */
export default defineEndpoint({
    meta: {
        displayName: "x402 Doctor Preflight",
        summary:
            "Check a paid x402 API before an agent pays it: go, caution or no_go, with reasons.",
        description: "Call this before an agent pays an x402 endpoint it " +
            "has not used before. x402 Doctor requests the endpoint the way " +
            "a paying agent would and checks the 402 challenge (version, " +
            "networks, asset, price against max_usd), the payout address " +
            "(OFAC screen, and the pay_to you were asked to pay against the " +
            "seller's record) and the seller's history in a daily index of " +
            "60,000+ paid endpoints. Returns verdict (go, caution or " +
            "no_go), safe_to_pay, next_step, the recommended payment " +
            "option, reasons with codes, and a signed receipt. Does not " +
            "pay the endpoint and does not prove it delivers; for that, " +
            "pay it once and check the answer.",
        docsUrl: "https://x402-doctor.fizzl.eu/openapi.json",
        categories: ["agent-payment-safety"],
        notes: ["$0.001 per check. Errors are free."],
    },
    endpoint: "/doctor/preflight",
    request: {
        method: "GET",
        path: "/api/v1/preflight",
        baseUrl: "https://x402-doctor.fizzl.eu",
    },
    input: { schema: { queryParams: zDoctorPreflightQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "check",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
});
