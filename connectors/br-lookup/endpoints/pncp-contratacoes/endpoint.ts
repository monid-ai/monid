import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zIsoDate, zModalidade, zPagina, zUf } from "../../schema/common.ts";

/** GET /v1/br/pncp/contratacoes — Brazil public procurements published in the PNCP */
export default defineEndpoint({
    meta: {
        displayName: "Brazil public procurements published in the PNCP",
        summary:
            "Brazil public tenders / licitaciones published in this date range, optional UF.",
        description:
            "Official source: PNCP consulta API (gov.br). Data date: data_publicacao_pncp, cached 15 min. Answers: Brazil public tenders / licitaciones published in this date range, optional UF. Input: de and ate (YYYY-MM-DD, max 31 days), optional uf, modalidade (default 6), pagina. Output fields: total, contratacoes (numero_pncp, objeto, orgao, uf, valor_estimado). Example: /v1/br/pncp/contratacoes?de=2026-11-20&ate=2026-11-23&uf=SC&modalidade=6. Price: US$0.003. One page of 10 rows.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/pncp/contratacoes" },
    input: {
        schema: {
            queryParams: z.object({
                de: zIsoDate.optional(),
                ate: zIsoDate.optional(),
                modalidade: zModalidade.optional(),
                uf: zUf.optional(),
                pagina: zPagina.optional(),
            }).strict(),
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
