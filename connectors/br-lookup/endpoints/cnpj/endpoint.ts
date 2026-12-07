import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/cnpj/{cnpj} — Brazil KYB company verification (consulta CNPJ, Receita Federal) */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil KYB company verification (consulta CNPJ, Receita Federal)",
        summary:
            "KYB Brazil company verification / consulta CNPJ — razao_social, situacao (Ativa, Suspensa, Baixada), CNAE, address, natureza, porte, Simples, MEI. For company verification brazil, credit underwriting and loan broker due diligence.",
        description:
            "Official source: Receita Federal (Brazilian IRS) open CNPJ file via Minha Receita (CC BY). Data date: monthly dump, cached 24h, fetched_at. Answers: KYB Brazil company verification / consulta CNPJ — razao_social, situacao (Ativa, Suspensa, Baixada), CNAE, address, natureza, porte, Simples, MEI. For company verification brazil, credit underwriting and loan broker due diligence. Input: path cnpj, 14 characters. Example: /v1/cnpj/00000000000191. Price: US$0.002. No CPF, no QSA, no score.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/cnpj/{cnpj}" },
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
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
