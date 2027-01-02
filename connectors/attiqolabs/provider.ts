import { defineProvider, presets } from "@shared/core";

/**
 * AttiqoLabs Agent Store (India) — prepaid REST gateway for Indian identity
 * validation, regulatory updates, compliance deadlines, FX/RBI rates, and
 * APMC mandi prices (https://attiqo-store.pages.dev).
 *
 * Every endpoint posts synchronously to `POST /v1/run/<toolId>` with a
 * Bearer API key (`ATTIQOLABS_CREDENTIALS_API_KEY` or `ATTIQOLABS_API_KEY`),
 * a UUID `Idempotency-Key` seeded from `data.run.runId`, and the envelope
 * `{ version: 1, max_price_paise, payload }`.
 *
 * BILLING: 1 credit = 1 INR paisa (100 paise = INR 1.00). Every terminal
 * response includes `charged_paise` (and `released_paise`). The provider-level
 * `consolidate` hook claims `charged_paise` when positive and omits `output`
 * so the caller keeps the full receipt envelope. When a call fails upstream or
 * matches no data (`state: "failed"`, `charged_paise: 0`), both `consolidate`
 * and each endpoint's `evidence` hook settle at 0.
 *
 * RATE CARD (https://attiqo-store.pages.dev/docs, checked 2027-01-01):
 *   - in.identity.validate:    10 paise / call
 *   - in.markets.rates:        10 paise / call
 *   - in.compliance.deadlines: 25 paise / call
 *   - in.agri.mandi_prices:    25 paise / call
 *   - in.regulatory.updates:   50 paise / call
 */
export default defineProvider({
    name: "attiqolabs",
    meta: {
        displayName: "AttiqoLabs",
        summary:
            "Indian identity format validation, RBI/SEBI updates, compliance deadlines, FX/RBI rates, and APMC mandi prices.",
        description:
            "India-focused data and validation APIs for AI agents, billed per call in INR paise with zero charge on failed or unmatched runs. Covers structural GSTIN/PAN/IFSC checks, RBI and SEBI RSS updates, a static Indian statutory compliance calendar, hand-maintained RBI policy rates with indicative Frankfurter v2 INR FX rates, and daily AGMARKNET APMC wholesale mandi prices.",
        homepageUrl: "https://attiqo-store.pages.dev",
        docsUrl: "https://attiqo-store.pages.dev/docs",
        categories: ["government-data"],
        notes: [
            "1 credit = 1 INR paisa (100 paise = INR 1.00).",
            "Every response settles from the gateway's `charged_paise` receipt; failed, stale, or unmatched runs return `charged_paise: 0` and bill nothing.",
            "Requests require a UUID `Idempotency-Key` header, supplied automatically from `data.run.runId`.",
            "Accounts are prepaid in INR via https://attiqo-store.pages.dev.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://agent-store-vqtm.onrender.com" },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    usage: {
        credits: { default: { label: "INR paise" } },
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalNum(
                data.output,
                "$.charged_paise",
            );
            return {
                credits: {
                    ...(typeof charged === "number" && charged > 0
                        ? { default: charged }
                        : {}),
                },
            };
        },
    },
});
