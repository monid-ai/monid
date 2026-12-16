import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/pgfn/divida-ativa/{cnpj} — Brazil credit check: PGFN divida ativa federal tax debt by CNPJ */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil credit check: PGFN divida ativa federal tax debt by CNPJ",
        summary:
            "Brazil credit check: PGFN divida ativa federal tax debt by CNPJ",
        description:
            "Official source: PGFN dados abertos, dívida ativa da União and FGTS (ODC-By, PGFN). Data date: quarterly snapshot, fields trimestre and referencia, not today. Answers: Brazil credit check / consulta dívida ativa (PGFN divida ativa) by CNPJ — inscriptions and BRL by status, ajuizadas. For KYB and loan-broker due diligence (XLS-66). Output: constava, como_devedor_principal, por_situacao. Example: /v1/br/pgfn/divida-ativa/33000167000101. Price: US$0.003. No score. Not a certidão.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/pgfn/divida-ativa/{cnpj}" },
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
