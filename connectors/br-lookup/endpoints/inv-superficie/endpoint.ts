import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zPlace, zYearQuery } from "../../schema/common.ts";

/** GET /v1/ar/inv/superficie — Argentina vineyard area (superficie de vinedo) by province */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina vineyard area (superficie de vinedo) by province",
        summary: "Argentina vineyard area (superficie) by province.",
        description:
            "Official source: INV open data on vineyard area. Data date: published year in the file, cached. Answers: Argentina vineyard area (superficie) by province. Input: query anio and provincia (both required). Output fields: filas. Example: /v1/ar/inv/superficie?anio=2024&provincia=Mendoza. Price: US$0.002.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/inv/superficie" },
    input: {
        schema: {
            queryParams: z.object({
                anio: zYearQuery,
                provincia: zPlace,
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
