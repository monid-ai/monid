import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zConector,
    zLat,
    zLon,
    zMinKw,
    zOperador,
    zRadio,
    zRapido,
    zUf,
} from "../../schema/common.ts";

/** GET /v1/br/ev/carregadores — Brazil EV charging stations and fast chargers */
export default defineEndpoint({
    meta: {
        displayName: "Brazil EV charging stations and fast chargers",
        summary:
            "EV charging stations Brazil / fast chargers Brazil, by state or nearby point.",
        description:
            "Official source: OpenStreetMap (ODbL) and Open Charge Map contributor export (CC BY 4.0). Data date: fetched_at, cached 24h. Answers: EV charging stations Brazil / fast chargers Brazil, by state or nearby point. Input: optional lat, lon, radio_km, estado (UF), min_kw, operador, conector, rapido=1 (>=50 kW). Output: total, cargadores. Example: /v1/br/ev/carregadores?rapido=1&estado=SP. Price: US$0.003. Not live occupancy; not an official registry.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/ev/carregadores" },
    input: {
        schema: {
            queryParams: z.object({
                lat: zLat.optional(),
                lon: zLon.optional(),
                radio_km: zRadio.optional(),
                estado: zUf.optional(),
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
