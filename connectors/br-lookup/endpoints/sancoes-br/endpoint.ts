import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/sancoes/{cnpj} — Brazil KYB company sanctions: CEIS, CNEP, CEPIM, leniency */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil KYB company sanctions: CEIS, CNEP, CEPIM, leniency",
        summary:
            "KYB Brazil company sanctions / counterparty check — is this CNPJ in CEIS, CNEP, CEPIM or leniency lists?",
        description:
            "Official source: Portal da Transparência open-data ZIPs (CEIS, CNEP, CEPIM, leniency). Data date: per file, index refreshed daily, fetched_at. Answers: KYB Brazil company sanctions / counterparty check — is this CNPJ in CEIS, CNEP, CEPIM or leniency lists? Input: path cnpj, 14 characters. Output fields: encontrado, total, por_cadastro, registros, datasets. Example: /v1/br/sancoes/00000000000191. Price: US$0.003. CNPJ only. Not a criminal-record search.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/sancoes/{cnpj}" },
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
