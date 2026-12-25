import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDocumento, zName } from "../../schema/common.ts";

/** GET /v1/sancoes/onu — UN consolidated sanctions search (KYB screening) */
export default defineEndpoint({
    meta: {
        displayName: "UN consolidated sanctions search (KYB screening)",
        summary:
            "Sanctions screening of a borrower or counterparty (KYB, loan broker due diligence, XRPL lending XLS-66) — does this name or document appear on the UN consolidated list?",
        description:
            "Official source: UN Security Council consolidated list (XML). Data date: dateGenerated, cached 24h, fetched_at. Answers: sanctions screening of a borrower or counterparty (KYB, loan broker due diligence, XRPL lending XLS-66) — does this name or document appear on the UN consolidated list? Input: query nombre and/or documento, normalized match. Output: date_generated, total, registros, truncado. Example: /v1/sancoes/onu?nombre=ERIC. Price: US$0.003. Screening aid, up to 20 hits.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/sancoes/onu" },
    input: {
        schema: {
            // at least one selector: a union of .required arms
            queryParams: z.union([
                z.object({
                    nombre: zName,
                    documento: zDocumento.optional(),
                }).strict(),
                z.object({
                    nombre: zName.optional(),
                    documento: zDocumento,
                }).strict(),
            ]),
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
