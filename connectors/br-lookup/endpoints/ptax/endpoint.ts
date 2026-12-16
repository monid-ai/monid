import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zIsoDate } from "../../schema/common.ts";

/** GET /v1/bcb/ptax — Brazil USD/BRL PTAX official rate on a date (dolar PTAX) */
export default defineEndpoint({
    meta: {
        displayName: "Brazil USD/BRL PTAX official rate on a date (dolar PTAX)",
        summary: "Brazil official USD PTAX close (compra/venda) on a date.",
        description:
            "Official source: Banco Central do Brasil Olinda PTAX API (ODbL 1.0). Data date: field data, cached 1h. Answers: Brazil official USD PTAX close (compra/venda) on a date. Input: query date YYYY-MM-DD. Output fields: data, compra, venda. Example: /v1/bcb/ptax?date=2026-11-13. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/bcb/ptax" },
    input: {
        schema: {
            queryParams: z.object({
                date: zIsoDate,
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
