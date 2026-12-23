import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Freight Weather & Tariff Radar",
        summary:
            "Open-Meteo × AccuWeather × AAA diesel × NWS × GDELT × USITC freight risk radar — $0.50/call.",
        description:
            "Use when monitoring a port or freight hub for severe weather delays, US diesel spikes, GDELT news and HTS tariffs. Requires hub_city (optional us_state_code, hs_code, commodity_keyword). Fuses Open-Meteo, AccuWeather, AAA diesel, NWS alerts, GDELT news and USITC HTS into a 0-100 risk score. $0.50/call ($0 on errors). Not for live vessel AIS tracking, parcel quotes, or full CN-US Section 301 landed cost.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/global-commodity-freight-weather-risk.json",
        categories: ["decision-models", "government-data"],
        notes: [
            "Requires hub_city (optional us_state_code, hs_code, commodity_keyword).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/global-commodity-freight-weather-risk",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R50 report",
            consumes: { credit: "default", amount: 0.50 },
        },
    },
});
