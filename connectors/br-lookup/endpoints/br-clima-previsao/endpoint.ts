import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCidadeBr, zIbge7, zLat, zLon, zUf } from "../../schema/common.ts";

/** GET /v1/br/clima/previsao — Brazil weather forecast by city, IBGE code or coordinates (INMET) */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil weather forecast by city, IBGE code or coordinates (INMET)",
        summary:
            "Brazil 5-day weather forecast (previsao do tempo) for a Brazilian city.",
        description:
            "Official source: INMET Instituto Nacional de Meteorologia, PrevMet forecast by municipality. Data date: INMET issue, cached 1h, fetched_at. Answers: Brazil 5-day weather forecast (previsao do tempo) for a Brazilian city. Input: query cidade (+ optional uf), ibge (7-digit municipality code), or lat and lon together. Output: previsao per day (resumo, temp_min_c, temp_max_c, umidade, vento; morning/afternoon/night for the first days). Example: /v1/br/clima/previsao?ibge=3550308. Price: US$0.002.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/clima/previsao" },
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
