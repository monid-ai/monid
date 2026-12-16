import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPlace, zYearQuery } from "../../schema/common.ts";

/** GET /v1/ar/snic — Argentina crime counts by province (estadisticas criminales SNIC) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina crime counts by province (estadisticas criminales SNIC)",
        summary: "Argentina official crime counts by province and offence.",
        description:
            "Official source: SNIC open crime statistics, Ministerio de Seguridad. Data date: published year in the file. Answers: Argentina official crime counts by province and offence. Input: anio, provincia, delito. Output fields: valor, unidad. Example: /v1/ar/snic?anio=2024&provincia=Mendoza&delito=homicidios-dolosos. Price: US$0.002. Public statistics, not a personal criminal record.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/snic" },
    input: {
        schema: {
            queryParams: z.object({
                anio: zYearQuery,
                provincia: zPlace,
                delito: zPlace,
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
