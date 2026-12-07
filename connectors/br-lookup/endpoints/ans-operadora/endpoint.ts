import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zRegistro } from "../../schema/common.ts";

/** GET /v1/br/ans/operadora/{doc} — ANS health-plan operator lookup */
export default defineEndpoint({
    meta: {
        displayName: "ANS health-plan operator lookup",
        summary:
            "KYB Brazil counterparty check — is this CNPJ or ANS registry an authorized health-plan operator (operadora / prepaga)? Registry status for due diligence, not a credit assessment.",
        description:
            "Official source: ANS open data Relatorio_cadop.csv (active operators). Data date: file date, cached 24h, fetched_at. Answers: KYB Brazil counterparty check — is this CNPJ or ANS registry an authorized health-plan operator (operadora / prepaga)? Registry status for due diligence, not a credit assessment. Input: path doc, CNPJ or ANS registry. Output fields: encontrado, operadoras (registro, razao_social, modalidade, uf). Example: /v1/br/ans/operadora/19541931000125. Price: US$0.003.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/ans/operadora/{doc}" },
    input: {
        schema: {
            pathParams: z.object({
                doc: zRegistro,
            }).strict(),
            queryParams: zNoQuery,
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
