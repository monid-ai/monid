import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDocumento, zName } from "../../schema/common.ts";

/** GET /v1/ar/repet — Argentina RePET terrorism sanctions search */
export default defineEndpoint({
    meta: {
        displayName: "Argentina RePET terrorism sanctions search",
        summary:
            "Sanctions / AML screening — does this name or document appear on Argentina's RePET terrorism-financing list?",
        description:
            "Official source: Ministerio de Justicia, RePET public JSON. Data date: list published on the RePET site, cached 24h, fetched_at. Answers: sanctions / AML screening — does this name or document appear on Argentina's RePET terrorism-financing list? Input: query nombre and/or documento, exact normalized match, not a full dump. Output fields: total_personas, total_entidades, personas, entidades, truncado. Example: /v1/ar/repet?nombre=ABBAS%20RASHIDI. Price: US$0.003. AML list, not a criminal record.",
        docsUrl: "https://brlookup.duckdns.org/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/repet" },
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
