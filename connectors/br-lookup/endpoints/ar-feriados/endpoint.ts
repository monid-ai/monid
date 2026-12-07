import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zYearPath } from "../../schema/common.ts";

/** GET /v1/ar/feriados/{ano} — Argentina national holidays (feriados) for a year */
export default defineEndpoint({
    meta: {
        displayName: "Argentina national holidays (feriados) for a year",
        summary: "Argentina national public holidays in that year.",
        description:
            "Official source: Argentine national holiday statutes, not a scraped calendar. Data date: the requested year. Answers: Argentina national public holidays in that year. Input: path ano. Output fields: feriados (data, nome). Example: /v1/ar/feriados/2026. Price: US$0.001. Bridge days are not invented.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/feriados/{ano}" },
    input: {
        schema: {
            pathParams: z.object({
                ano: zYearPath,
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
