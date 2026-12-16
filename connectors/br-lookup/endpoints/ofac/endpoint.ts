import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zName } from "../../schema/common.ts";

/** GET /v1/sancoes/ofac — OFAC SDN sanctions name search (KYB screening) */
export default defineEndpoint({
    meta: {
        displayName: "OFAC SDN sanctions name search (KYB screening)",
        summary:
            "Sanctions screening of a borrower or counterparty (KYB, loan broker due diligence, RLUSD/XRPL lending) — does this name appear on the OFAC SDN list (aliases included)?",
        description:
            "Official source: OFAC SDN list (CSV). Data date: list publication, cached 24h, fetched_at. Answers: sanctions screening of a borrower or counterparty (KYB, loan broker due diligence, RLUSD/XRPL lending) — does this name appear on the OFAC SDN list (aliases included)? Input: query nombre, normalized match. Output: total, registros (ent_num, nombre, tipo, programas, alias), truncado. Example: /v1/sancoes/ofac?nombre=BANCO%20NACIONAL%20DE%20CUBA. Price: US$0.003. Screening aid, up to 20 hits.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/sancoes/ofac" },
    input: {
        schema: {
            queryParams: z.object({
                nombre: zName,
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
