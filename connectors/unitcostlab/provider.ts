import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * UnitCostLab (unitcostlab.com) — deterministic China/Hong Kong to US
 * landed-cost, 2026 stacked tariff, CBP fee, and PGA compliance API at
 * `https://api.unitcostlab.com` with `Authorization: Bearer <key>`.
 *
 * Billing: UnitCostLab publishes a flat USD rate ($0.12 per successful
 * HTTP 200 calculation; validation, auth, and server errors are free), so
 * the Monid-facing pool is US dollars (`default`) with a provider-level
 * PER_CALL model (the Exa / Keenable posture).
 *
 * Vendor non-2xx is DATA: errors arrive as `{ error, message? }` or
 * `{ error: "VALIDATION_ERROR", issues: [{ path, message }] }`, which
 * `output.fromError` digests while preserving the raw payload under `raw`.
 */
export default defineProvider({
    name: "unitcostlab",
    meta: {
        displayName: "UnitCostLab",
        summary:
            "China/HK to US landed cost, 2026 stacked tariffs, CBP fees, " +
            "and CPSC/FDA/FCC compliance.",
        description: "Deterministic China and Hong Kong to US landed-cost " +
            "and tariff calculation API built on official USITC HTSUS " +
            "schedules, CBP FY2027 MPF/HMF fee tables, and live US CPSC " +
            "recall records. Combines 10-digit HTSUS classification, " +
            "stacked duty rates (MFN, Section 301 Lists 1-4A, July 2026 " +
            "12.5% Section 301 Forced Labor 9903.05.31, and Section 232, " +
            "confirming IEEPA tariffs terminated Feb 2026), volumetric " +
            "freight optimization, and mandatory CBP PGA compliance " +
            "flags in a single call.",
        homepageUrl: "https://unitcostlab.com",
        docsUrl: "https://api.unitcostlab.com/openapi.json",
        categories: ["government-data"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.unitcostlab.com" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "landed-cost call",
            consumes: { credit: "default", amount: 0.12 },
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error");
            const message = utils.json.optionalGet(data.output, "$.message");
            const firstIssue = utils.json.optionalGet(
                data.output,
                "$.issues[0].message",
            );
            const text = [message, firstIssue, code].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string"
                    ? text
                    : "UnitCostLab API error",
                ...(typeof code === "string" && code !== ""
                    ? { error_code: code }
                    : {}),
                raw: data.output,
            };
        },
    },
});
