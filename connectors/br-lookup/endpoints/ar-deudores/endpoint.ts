import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCuitEmpresa, zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/bcra/deudores/{cuit} — Argentina company credit file and bounced checks by CUIT (KYB, underwriting input) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina company credit file and bounced checks by CUIT (KYB, underwriting input)",
        summary:
            "Argentina company credit file for credit underwriting and loan broker due diligence (KYB, XRPL lending XLS-66) — situation and bounced checks by CUIT.",
        description:
            "Official source: BCRA public API Central de Deudores v1.0. Data date: periodo of latest month, cached 1h, fetched_at. Answers: Argentina company credit file for credit underwriting and loan broker due diligence (KYB, XRPL lending XLS-66) — situation and bounced checks by CUIT. Input: path cuit, company prefix 30/33/34. Output: denominacion, periodo, situacion_maxima, deudas, cheques_rechazados, aviso. Example: /v1/ar/bcra/deudores/30546689979. Price: US$0.003. No personal CUIT.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/bcra/deudores/{cuit}" },
    input: {
        schema: {
            pathParams: z.object({
                cuit: zCuitEmpresa,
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
