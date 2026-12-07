import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zConector,
    zLat,
    zLon,
    zMinKw,
    zOperador,
    zPlace,
    zRadio,
    zRapido,
} from "../../schema/common.ts";

/** GET /v1/ar/ev/cargadores — Argentina EV charging stations and fast chargers */
export default defineEndpoint({
    meta: {
        displayName: "Argentina EV charging stations and fast chargers",
        summary:
            "EV charging stations Argentina, fast chargers, Tesla Supercharger Argentina (public points; YPF Tesla Superchargers appear once mapped).",
        description:
            "Official source: OpenStreetMap (ODbL) and Open Charge Map contributor export (CC BY 4.0). Data date: fetched_at, cached 24h. Answers: EV charging stations Argentina, fast chargers, Tesla Supercharger Argentina (public points; YPF Tesla Superchargers appear once mapped). Input: optional lat, lon, radio_km, provincia, min_kw, operador, conector, rapido=1 (>=50 kW). Output: total, cargadores. Example: /v1/ar/ev/cargadores?rapido=1. Price: US$0.003. Not live occupancy; not an official registry.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/ev/cargadores" },
    input: {
        schema: {
            queryParams: z.object({
                lat: zLat.optional(),
                lon: zLon.optional(),
                radio_km: zRadio.optional(),
                provincia: zPlace.optional(),
                min_kw: zMinKw.optional(),
                operador: zOperador.optional(),
                conector: zConector.optional(),
                rapido: zRapido.optional(),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.003 },
        },
    },
});
