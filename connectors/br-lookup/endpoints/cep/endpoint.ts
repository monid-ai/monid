import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCep, zNoQuery } from "../../schema/common.ts";

/** GET /v1/cep/{cep} — Brazil CEP postal code to address lookup (consulta CEP) */
export default defineEndpoint({
    meta: {
        displayName: "Brazil CEP postal code to address lookup (consulta CEP)",
        summary:
            "Brazil address lookup by CEP (consulta CEP) — street, neighborhood, city, and state.",
        description:
            "Official source: none. Community OpenCEP gateway, not the Correios contract. Data date: cached 7 days, field fetched_at. Answers: Brazil address lookup by CEP (consulta CEP) — street, neighborhood, city, and state. Input: path cep, 8 digits. Output fields: logradouro, bairro, localidade, uf. Example: /v1/cep/01001000. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/cep/{cep}" },
    input: {
        schema: {
            pathParams: z.object({
                cep: zCep,
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
