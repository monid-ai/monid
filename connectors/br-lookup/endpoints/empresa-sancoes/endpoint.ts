import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/empresa/{cnpj}/sancoes — Brazil company verification: KYB sanctions of firm and partners */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil company verification: KYB sanctions of firm and partners",
        summary:
            "Company verification brazil / KYB sanctions screen — do this CNPJ or its partners appear on Brazil, OFAC, UN or RePET lists?",
        description:
            "Official source: Minha Receita QSA, Portal da Transparência, MTE lista suja, OFAC, UN, RePET. Data date: each list cache, fetched_at. Answers: company verification brazil / KYB sanctions screen — do this CNPJ or its partners appear on Brazil, OFAC, UN or RePET lists? Input: path cnpj. Output fields: empresa, socios, resumen, aviso. Example: /v1/empresa/33000167000101/sancoes. Price: US$0.005. CNPJ exact. No CPF. Not a criminal-record search.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/empresa/{cnpj}/sancoes" },
    input: {
        schema: {
            pathParams: z.object({
                cnpj: zCnpj,
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
