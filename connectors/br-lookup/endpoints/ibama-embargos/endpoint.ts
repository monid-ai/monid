import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/ibama/embargos/{cnpj} — IBAMA environmental embargo lookup by CNPJ */
export default defineEndpoint({
    meta: {
        displayName: "IBAMA environmental embargo lookup by CNPJ",
        summary:
            "KYB Brazil environmental counterparty risk for credit underwriting and loan broker due diligence — does this CNPJ have a published IBAMA embargo?",
        description:
            "Official source: IBAMA open data termos de embargo CSV. Data date: file date, refreshed daily, fetched_at. Answers: KYB Brazil environmental counterparty risk for credit underwriting and loan broker due diligence — does this CNPJ have a published IBAMA embargo? Input: path cnpj, 14 characters. Output fields: encontrado, total, embargos (tad, data, uf, municipio, area, status). Example: /v1/br/ibama/embargos/00000000000191. Price: US$0.003. CNPJ only; no CPF. Not a criminal-record search.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/ibama/embargos/{cnpj}" },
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
            consumes: { credit: "default", amount: 0.003 },
        },
    },
});
