import { defineProvider, presets } from "@shared/core";

/**
 * HirePulse: company hiring signals for agents. One company domain in,
 * the company's public job board found across ATS vendors (Greenhouse,
 * Lever, Ashby, Workable, Recruitee, SmartRecruiters and others), then a
 * hiring-intent score. JSON over HTTPS
 * against `https://api.gethirepulse.xyz/v1`.
 *
 * AUTH: a prepaid HirePulse credit key (`hpc_…`, or a card license key)
 * sent as `Authorization: Bearer`. The key holds a USD balance and each
 * billable result deducts its price.
 *
 * BILLING: THE POOL IS DOLLARS. HirePulse charges only results whose
 * top-level `status` is `ok`. The other documented statuses
 * (`no_open_jobs`, `unreachable`, `not_found`) and invalid input are
 * free. Each endpoint counts one RESULT when
 * `status == "ok"`, else zero. The charge is also stated in the
 * `X-Usage-Charged-Micro-Usd` response header.
 *
 * Rate card (https://api.gethirepulse.xyz/openapi.json, the
 * `x-payment-info` price on `POST /v1/company-intent`: fixed, USD
 * 0.010000; verified 2026-12-11): $0.01 per result with `status` `ok`.
 * A credit key is charged the same per-result price as an x402 payment.
 *
 * ERRORS: RFC 9457 problem JSON `{type, title, status, detail, code,
 * hint, retryable}`. Nothing is charged on an error.
 */
export default defineProvider({
    name: "hirepulse",
    meta: {
        displayName: "HirePulse",
        summary:
            "Company hiring signals from a domain: the public ATS job board found and scored as a 0-100 hiring-intent signal.",
        description: "Hiring signals for one company domain. HirePulse " +
            "finds the company's public job board across ATS vendors, " +
            "removes duplicate postings, and returns a 0-100 hiring-intent " +
            "score with open roles, recent postings, functions and " +
            "technologies. Only results with data are billed. A domain with no " +
            "job board or no data is free.",
        homepageUrl: "https://gethirepulse.xyz",
        docsUrl: "https://api.gethirepulse.xyz/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Send a bare hostname such as `ramp.com` in `domain`, not a URL path or a keyword.",
            "A result with `status` other than `ok` is not charged.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.gethirepulse.xyz/v1" },
    /** A cold lookup reads several ATS boards; most answer in under 20s. */
    timeouts: { requestMs: 60_000, runMs: 65_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
    output: {
        fromError: ({ data, utils }) => {
            const detail = utils.json.optionalGet(data.output, "$.detail");
            const code = utils.json.optionalGet(data.output, "$.code");
            return {
                message: typeof detail === "string" && detail !== ""
                    ? detail
                    : "HirePulse API error",
                ...(typeof code === "string" ? { code } : {}),
            };
        },
    },
});
