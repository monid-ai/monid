import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/cvm/cia/{cnpj} — CVM listed-company registration by CNPJ */
export default defineEndpoint({
    meta: {
        displayName: "CVM listed-company registration by CNPJ",
        summary:
            "KYB Brazil listed company, counterparty risk for credit underwriting and loan broker due diligence — is this CNPJ a CVM issuer, suspended or in judicial recovery?",
        description:
            "Official source: CVM cadastro de companhias abertas (CSV). Data date: file date, cached 24h, fetched_at. Answers: KYB Brazil listed company, counterparty risk for credit underwriting and loan broker due diligence — is this CNPJ a CVM issuer, suspended or in judicial recovery? Input: path cnpj, 14 characters. Output fields: encontrado, registros (situacion, sector, codigo_cvm). Example: /v1/br/cvm/cia/08773135000100. Price: US$0.003. Not a credit rating. Negative result is valid.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/cvm/cia/{cnpj}" },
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
