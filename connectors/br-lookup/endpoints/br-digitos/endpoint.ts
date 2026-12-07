import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCpfOrCnpj, zNoQuery } from "../../schema/common.ts";

/** GET /v1/br/documento/{documento}/digitos — Brazil CPF or CNPJ check digit validation (digitos verificadores) */
export default defineEndpoint({
    meta: {
        displayName:
            "Brazil CPF or CNPJ check digit validation (digitos verificadores)",
        summary: "Are these Brazil CPF or CNPJ check digits valid?",
        description:
            "Official source: none. Local check-digit math, no bureau or registry lookup. Data date: none. Answers: are these Brazil CPF or CNPJ check digits valid? Input: path documento, 11 or 14 digits. Output fields: valido, tipo. Example: /v1/br/documento/00000000000191/digitos. Price: US$0.001. Does not look up the person or company.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/br/documento/{documento}/digitos" },
    input: {
        schema: {
            pathParams: z.object({
                documento: zCpfOrCnpj,
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
