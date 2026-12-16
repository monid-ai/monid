import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/bcb/ipca — Brazil monthly inflation IPCA (inflacao, IBGE via Banco Central) */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil monthly inflation IPCA (inflacao, IBGE via Banco Central)",
        summary: "Brazil inflation — latest monthly IPCA percent change.",
        description:
            "Official source: IBGE IPCA, republished by Banco Central do Brasil SGS series 433 (ODbL 1.0). Data date: field data, cached 1h. Answers: Brazil inflation — latest monthly IPCA percent change. Input: none. Output fields: data, valor, unidade (%). Example: /v1/bcb/ipca. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/bcb/ipca" },
    input: {
        schema: {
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
