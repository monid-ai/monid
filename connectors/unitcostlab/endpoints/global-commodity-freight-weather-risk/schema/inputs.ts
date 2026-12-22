import { z } from "zod";

export const body = z.strictObject({
    "hub_city": z.string().min(2).max(80).describe(
        'Port, airport or logistics hub city name for Open-Meteo and AccuWeather forecasts (e.g. "Savannah", "Los Angeles", "Rotterdam").',
    ),
    "us_state_code": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        'Optional two-letter US state code (e.g. "GA", "CA", "TX") for live US NWS severe weather alerts and AAA state diesel pricing.',
    ).optional(),
    "hs_code": z.string().regex(new RegExp("^\\d{4,10}(\\.\\d{2})*$", "u"))
        .describe(
            'Optional 6–10 digit USITC HTS/HS commodity code (e.g. "8507.60.0020") to attach baseline US general tariff rate.',
        ).optional(),
    "commodity_keyword": z.string().min(2).max(80).describe(
        'Optional commodity or port name for GDELT live disruption news lookup (e.g. "container port strike").',
    ).optional(),
    "forecast_days": z.number().int().min(1).max(10).optional().describe(
        "Number of forecast days for Open-Meteo precipitation and wind-gust outlook (1–10, default 5).",
    ),
});
