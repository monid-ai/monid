import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { attiqoEstimate, attiqoEvidence } from "../../schema/receipt.ts";
import { zAgriMandiPricesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Indian APMC Mandi Prices",
        summary:
            "Daily Indian agricultural wholesale market prices (INR per quintal) from AGMARKNET via data.gov.in.",
        description:
            "Returns wholesale min, max, and modal prices in INR per quintal (100 kg) reported by Indian " +
            "APMC mandis (AGMARKNET / data.gov.in), filtered by state and optionally commodity, district, " +
            "or market. When no records match or the state is missing from the current snapshot, the gateway " +
            "returns HTTP 200 with `state: 'failed'`, `charged_paise: 0`, and `reason_codes` such as " +
            "`no_records_matched` or `state_not_found` — billing zero paise. " +
            "Note: daily snapshots merge recent arrivals across days and may not be sorted strictly " +
            "newest-first when capped by `limit`; check each row's `arrival_date`.",
        docsUrl: "https://attiqo-store.pages.dev/docs",
        categories: ["government-data"],
        notes: [
            "25 INR paise per charged call; 0 paise when `no_records_matched`, `state_not_found`, or non-2xx error.",
            "Units are INR per quintal (100 kg) as reported by each market.",
            "Freshness window: 36 hours (`max_age_hours: 36`).",
        ],
    },
    endpoint: "/agri-mandi-prices",
    request: { method: "POST", path: "/v1/run/in.agri.mandi_prices" },
    input: { schema: { body: zAgriMandiPricesBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 25 },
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
                path: "/v1/run/in.agri.mandi_prices",
                headers: { "Idempotency-Key": data.run.runId },
                body: {
                    version: 1,
                    max_price_paise: 25,
                    payload: data.input.body ?? {},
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
