import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/bcb/selic — Brazil Selic target rate (taxa Selic, Banco Central) */
export default defineEndpoint({
    meta: {
        displayName: "Brazil Selic target rate (taxa Selic, Banco Central)",
        summary: "Brazil Selic / Copom target interest rate.",
        description:
            "Official source: Banco Central do Brasil SGS series 432 (ODbL 1.0). Data date: field data on the latest published point, cached 1h. Answers: Brazil Selic / Copom target interest rate. Input: none. Output fields: data, valor, unidade (% a.a.). Example: /v1/bcb/selic. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/bcb/selic" },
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
