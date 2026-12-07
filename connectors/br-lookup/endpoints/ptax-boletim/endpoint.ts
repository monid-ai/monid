import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zIsoDate } from "../../schema/common.ts";

/** GET /v1/bcb/ptax/boletim — Brazil closing PTAX bulletin for every currency (boletim PTAX) */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil closing PTAX bulletin for every currency (boletim PTAX)",
        summary:
            "Brazil official PTAX close for every published currency on a date.",
        description:
            "Official source: Banco Central do Brasil Olinda PTAX boletim (ODbL 1.0). Data date: field data, cached 1h. Answers: Brazil official PTAX close for every published currency on a date. Input: query date YYYY-MM-DD. Output fields: data, moedas (simbolo, compra, venda). Example: /v1/bcb/ptax/boletim?date=2026-11-13. Price: US$0.003.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/bcb/ptax/boletim" },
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
            consumes: { credit: "default", amount: 0.003 },
        },
    },
});
