import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYearQuery } from "../../schema/common.ts";

/** GET /v1/ar/migraciones/movimientos — Argentina border entries and exits (movimientos migratorios) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina border entries and exits (movimientos migratorios)",
        summary:
            "Argentina border entries and exits (movimientos migratorios).",
        description:
            "Official source: Dirección Nacional de Migraciones open data. Data date: published year. Answers: Argentina border entries and exits (movimientos migratorios). Input: query anio. Output fields: total, filas. Example: /v1/ar/migraciones/movimientos?anio=2024. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/migraciones/movimientos" },
    input: {
        schema: {
            queryParams: z.object({
                anio: zYearQuery,
            }).strict(),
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
