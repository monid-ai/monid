import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYearQuery } from "../../schema/common.ts";

/** GET /v1/ar/inv/exportaciones — Argentina wine exports (exportaciones de vino), published INV file */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina wine exports (exportaciones de vino), published INV file",
        summary: "Argentina wine export totals from the official file.",
        description:
            "Official source: INV open data on Argentine wine exports. Data date: last month in the published file, cached. Answers: Argentina wine export totals from the official file. Input: query anio. Output fields: resumen, filas. Example: /v1/ar/inv/exportaciones?anio=2025. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/inv/exportaciones" },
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
