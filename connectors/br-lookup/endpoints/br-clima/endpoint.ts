import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCidadeBr, zIbge7, zLat, zLon, zUf } from "../../schema/common.ts";

/** GET /v1/br/clima — Brazil current weather by city, IBGE code or coordinates */
export default defineEndpoint({
    meta: {
        displayName: "Brazil current weather by city, IBGE code or coordinates",
        summary:
            "Brazil current weather (clima atual, tempo agora) for a Brazilian city.",
        description:
            "Official source: METAR/SPECI aerodrome weather observations (DECEA, Brazil) via NOAA Aviation Weather Center. Data date: observation hour_utc, cached 10 min, fetched_at. Answers: Brazil current weather (clima atual, tempo agora) for a Brazilian city. Input: query cidade (+ optional uf), ibge (7-digit municipality code), or lat and lon together. Output: temperatura_c, umidade, vento, visibilidade, pressao, nearest station and distance. Example: /v1/br/clima?cidade=S%C3%A3o%20Paulo&uf=SP. Price: US$0.002. Forecast: /v1/br/clima/previsao.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/clima" },
    input: {
        schema: {
            // at least one location (cidade, ibge, or lat and lon): a union of .required arms
            queryParams: z.union([
                z.object({
                    cidade: zCidadeBr,
                    uf: zUf.optional(),
                    ibge: zIbge7.optional(),
                    lat: zLat.optional(),
                    lon: zLon.optional(),
                }).strict(),
                z.object({
                    cidade: zCidadeBr.optional(),
                    uf: zUf.optional(),
                    ibge: zIbge7,
                    lat: zLat.optional(),
                    lon: zLon.optional(),
                }).strict(),
                z.object({
                    cidade: zCidadeBr.optional(),
                    uf: zUf.optional(),
                    ibge: zIbge7.optional(),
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
