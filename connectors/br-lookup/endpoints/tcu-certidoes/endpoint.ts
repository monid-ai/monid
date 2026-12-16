import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/tcu/certidoes/{cnpj} — Brazil TCU KYB certificates by CNPJ (company check) */
export default defineEndpoint({
    meta: {
        displayName: "Brazil TCU KYB certificates by CNPJ (company check)",
        summary:
            "KYB Brazil counterparty risk for credit underwriting and loan broker due diligence — is this CNPJ an inidôneo TCU bidder, or in CEIS or CNEP?",
        description:
            "Official source: TCU Plataforma de Certidões, public API (no key). Data date: data_hora_emissao, cached 6h, fetched_at. Answers: KYB Brazil counterparty risk for credit underwriting and loan broker due diligence — is this CNPJ an inidôneo TCU bidder, or in CEIS or CNEP? Input: path cnpj, 14 characters. Output fields: constam_registros, certidoes (tipo, emissor, situacao, observacao), advertencias. Example: /v1/br/tcu/certidoes/33000167000101. Price: US$0.003. Not a criminal-record search.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/tcu/certidoes/{cnpj}" },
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
