import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollWeatherForecastQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/weather/forecast — $0.003 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Weather Forecast",
        summary:
            "US weather forecast and active alerts from the National Weather Service.",
        description:
            "US weather forecast and active alerts from the National Weather Service for a US address or coordinates: upcoming day and night periods with temperature, precipitation chance, wind and detailed forecast text. Choose 1 to 14 periods (default 6). US locations only.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["government-data"],
    },
    endpoint: "/weather-forecast",
    request: { method: "GET", path: "/v1/weather/forecast" },
    input: { schema: { queryParams: zZaptollWeatherForecastQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.003 },
        },
    },
});
