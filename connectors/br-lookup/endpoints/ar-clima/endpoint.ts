import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCiudadAr, zLat, zLon, zProvinciaAr } from "../../schema/common.ts";

/** GET /v1/ar/clima — Argentina current weather by city, province or coordinates (SMN) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina current weather by city, province or coordinates (SMN)",
        summary:
            "Argentina current weather (clima actual, tiempo ahora) for an Argentine city.",
        description:
            "Official source: Servicio Meteorologico Nacional (SMN) open data, estado del tiempo en estaciones. Data date: observation fecha and hora_local (UTC-3), cached 10 min, fetched_at. Answers: Argentina current weather (clima actual, tiempo ahora) for an Argentine city. Input: query ciudad, provincia, or lat and lon together. Output: estacion, estado, temperatura_c, sensacion_termica_c, humedad_pct, viento, presion_hpa, distance. Example: /v1/ar/clima?ciudad=Rosario. Price: US$0.002. Forecast: /v1/ar/clima/pronostico.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/clima" },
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
