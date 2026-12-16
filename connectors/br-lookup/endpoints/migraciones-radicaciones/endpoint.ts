import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPlace, zYearQuery } from "../../schema/common.ts";

/** GET /v1/ar/migraciones/radicaciones — Argentina residence permits granted (radicaciones) */
export default defineEndpoint({
    meta: {
        displayName: "Argentina residence permits granted (radicaciones)",
        summary:
            "Argentina residence permits granted, filterable by year and nationality.",
        description:
            "Official source: Dirección Nacional de Migraciones open data. Data date: published year. Answers: Argentina residence permits granted, filterable by year and nationality. Input: anio, optional nacionalidad. Output fields: total, filas. Example: /v1/ar/migraciones/radicaciones?anio=2024&nacionalidad=Brasil. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/migraciones/radicaciones" },
    input: {
        schema: {
            queryParams: z.object({
                anio: zYearQuery,
                nacionalidad: zPlace.optional(),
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
