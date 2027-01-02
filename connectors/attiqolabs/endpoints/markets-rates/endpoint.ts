import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { attiqoEstimate, attiqoEvidence } from "../../schema/receipt.ts";

export default defineEndpoint({
    meta: {
        displayName: "Indian RBI Policy & Indicative FX Rates",
        summary:
            "Hand-maintained RBI policy rates (repo, SDF, MSF, bank rate) plus indicative INR FX rates for 10 currencies.",
        description:
            "Returns Reserve Bank of India (RBI) policy rates (repo, SDF, MSF, bank rate, stance — maintained " +
            "by hand from official MPC press releases with explicit `as_of` date and source URL) alongside " +
            "indicative INR exchange rates for USD, EUR, GBP, JPY, AED, SGD, AUD, CAD, CHF, and CNY " +
            "via Frankfurter v2 (blended central-bank reference rates, NOT official RBI/FBIL benchmark rates). " +
            "Takes no input parameters. Rejects missing FX at 0 paise instead of returning billed nulls.",
        docsUrl: "https://attiqo-store.pages.dev/docs",
        categories: ["macro"],
        notes: [
            "10 INR paise per charged call; 0 paise on stale/missing FX or non-2xx errors.",
            "FX rates are indicative reference rates via Frankfurter v2, not official RBI/FBIL benchmarks.",
            "RBI policy rates are hand-maintained after each MPC meeting; check `rbi_policy_rates.as_of`.",
        ],
    },
    endpoint: "/markets-rates",
    request: { method: "POST", path: "/v1/run/in.markets.rates" },
    input: { schema: {} },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 10 },
            label: "charged call",
            description: "1 when charged_paise > 0, 0 otherwise.",
        },
        estimate: attiqoEstimate,
        evidence: attiqoEvidence,
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/v1/run/in.markets.rates",
                headers: { "Idempotency-Key": data.run.runId },
                body: {
                    version: 1,
                    max_price_paise: 10,
                    payload: {},
                },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
