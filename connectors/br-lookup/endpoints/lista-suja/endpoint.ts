import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCpfOrCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/trabalho/lista-suja/{doc} — Brazil dirty-list employer lookup for KYB */
export default defineEndpoint({
    meta: {
        displayName: "Brazil dirty-list employer lookup for KYB",
        summary:
            "KYB Brazil counterparty risk for credit underwriting and loan broker due diligence — is this employer on the forced-labour (lista suja) or CEAC list?",
        description:
            "Official source: Ministério do Trabalho e Emprego, lista suja and CEAC CSVs. Data date: inclusao, cached 24h, fetched_at. Answers: KYB Brazil counterparty risk for credit underwriting and loan broker due diligence — is this employer on the forced-labour (lista suja) or CEAC list? Input: path doc, CNPJ (14) or CPF (11), exact match. Output fields: encontrado, lista_suja, ceac. Example: /v1/br/trabalho/lista-suja/00000000000191. Price: US$0.003. Negative is valid. Not a criminal-record search.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/trabalho/lista-suja/{doc}" },
    input: {
        schema: {
            pathParams: z.object({
                doc: zCpfOrCnpj,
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
