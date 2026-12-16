import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/empresa/{cnpj}/check — Brazil company verification by CNPJ (KYB and credit check) */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil company verification by CNPJ (KYB and credit check)",
        summary:
            "Company verification brazil / KYB Brazil company fact check by CNPJ — active or not, opening date, public QSA, Simples/MEI, flags (inativa, baixada, recem_aberta). For counterparty risk, credit check and loan broker due diligence (XRPL lending, XLS-66, RLUSD).",
        description:
            "Official source: Receita Federal (Brazilian IRS) open CNPJ file (CC BY). Data date: fetched_at, cached 24h. Answers: company verification brazil / KYB Brazil company fact check by CNPJ — active or not, opening date, public QSA, Simples/MEI, flags (inativa, baixada, recem_aberta). For counterparty risk, credit check and loan broker due diligence (XRPL lending, XLS-66, RLUSD). Input: path cnpj. Example: /v1/empresa/00000000000191/check. Price: US$0.03. No score.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/empresa/{cnpj}/check" },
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
            consumes: { credit: "default", amount: 0.03 },
        },
    },
});
