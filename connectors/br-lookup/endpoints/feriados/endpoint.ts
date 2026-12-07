import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zYearPath } from "../../schema/common.ts";

/** GET /v1/feriados/{ano} — Brazil national holidays (feriados) for a year */
export default defineEndpoint({
    meta: {
        displayName: "Brazil national holidays (feriados) for a year",
        summary: "Brazil national public holidays in that year.",
        description:
            "Official source: computed from Brazilian federal holiday law, not a scraped calendar. Data date: the requested year. Answers: Brazil national public holidays in that year. Input: path ano. Output fields: feriados (data, nome). Example: /v1/feriados/2026. Price: US$0.002. Carnival is not in this national list.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/feriados/{ano}" },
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
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
