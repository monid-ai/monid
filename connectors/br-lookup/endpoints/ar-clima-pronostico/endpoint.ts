import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCiudadAr, zLat, zLon, zProvinciaAr } from "../../schema/common.ts";

/** GET /v1/ar/clima/pronostico — Argentina weather forecast by city, province or coordinates (SMN) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina weather forecast by city, province or coordinates (SMN)",
        summary:
            "Argentina 5-day weather forecast (pronostico del tiempo) for an Argentine city.",
        description:
            "Official source: Servicio Meteorologico Nacional (SMN) open data, 5-day numerical forecast by station. Data date: SMN file, cached 1h, fetched_at. Answers: Argentina 5-day weather forecast (pronostico del tiempo) for an Argentine city. Input: query ciudad, provincia, or lat and lon together. Output: resumen_diario (temp_min_c, temp_max_c, precipitacion_mm) and pronostico_3h (temperatura, viento, precipitacion every 3 hours). Example: /v1/ar/clima/pronostico?ciudad=C%C3%B3rdoba. Price: US$0.002.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/clima/pronostico" },
    input: {
        schema: {
            // at least one location (ciudad, provincia, or lat and lon): a union of .required arms
            queryParams: z.union([
                z.object({
                    ciudad: zCiudadAr,
                    provincia: zProvinciaAr.optional(),
                    lat: zLat.optional(),
                    lon: zLon.optional(),
                }).strict(),
                z.object({
                    ciudad: zCiudadAr.optional(),
                    provincia: zProvinciaAr,
                    lat: zLat.optional(),
                    lon: zLon.optional(),
                }).strict(),
                z.object({
                    ciudad: zCiudadAr.optional(),
                    provincia: zProvinciaAr.optional(),
                    lat: zLat,
                    lon: zLon,
                }).strict(),
            ]),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
