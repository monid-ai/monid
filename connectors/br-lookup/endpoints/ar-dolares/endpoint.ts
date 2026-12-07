import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/dolares — Argentina dolar blue, official, MEP and CCL quotes (cotizacion del dolar) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina dolar blue, official, MEP and CCL quotes (cotizacion del dolar)",
        summary:
            "Dolar blue Argentina and the other dollar quotes (cotizacion del dolar) — official, blue, MEP, CCL, tarjeta, mayorista and cripto USD/ARS buy/sell.",
        description:
            "Official source: none. Community DolarAPI aggregator (MIT), not the BCRA. Data date: fecha_actualizacion on each quote, cached 15 min, fetched_at. Answers: dolar blue Argentina and the other dollar quotes (cotizacion del dolar) — official, blue, MEP, CCL, tarjeta, mayorista and cripto USD/ARS buy/sell. Input: none. Output fields: cotizaciones (casa, alias, compra, venta, fecha_actualizacion). Example: /v1/ar/dolares. Price: US$0.003. Official BCRA series remain at /v1/ar/cambio.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/dolares" },
    input: {
        schema: {
            queryParams: zNoQuery,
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
